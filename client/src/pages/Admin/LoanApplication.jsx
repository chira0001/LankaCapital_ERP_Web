import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { XCircle } from "lucide-react";
import { Input } from "@/component/ui/input";
import { Label } from "@/component/ui/label";
import { Textarea } from "@/component/ui/textarea";
import axiosAPI from "@/api/axiosAPI";
import { ToastContainer } from "react-toastify";
import { useAdminMenuAccess } from "@/lib/adminMenuAccess";
import LoanDetailsPaymentPanel from "@/component/LoanDetails/LoanDetailsPaymentPanel";
import { formatLoanDateTime } from "@/component/LoanDetails/loanDateTime";

const useToast = () => {
  return (toast) => console.log("Toast:", toast);
};

const formatLKR = (amount) =>
  new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
  }).format(Number(amount) || 0);

const EMPTY_FILTERS = {
  search: "",
  status: "",
};

const LoanApplication = () => {
  const toast = useToast();
  const { isSuperAdmin } = useAdminMenuAccess();

  const rowsPerPage = 10;

  const [applicationData, setApplicationData] = useState([]);
  const [loading, setLoading] = useState(true);

  // backend pagination meta
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedFilters, setDebouncedFilters] = useState(filters);

  const [selectedApp, setSelectedApp] = useState(null);
  const canEditLoanStatus =
    isSuperAdmin || selectedApp?.status?.toUpperCase() === "PENDING";
  const [showLoan, setShowLoan] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [isUpdatingLoan, setIsUpdatingLoan] = useState(false);

  const [loanUpdatePayload, setLoanUpdatePayload] = useState({
    amount: "",
    decisionNote: "",
    documentCharge: "",
    interestRate: "",
    installment: "",
    status: "",
  });

  // ✅ caching like Salary component (in-memory Map + abort inflight)
  const cacheRef = useRef(new Map()); // key -> { content, totalPages, totalElements }
  const abortRef = useRef(null);

  const cacheKey = useMemo(() => {
    return `${page}:${rowsPerPage}:${JSON.stringify(debouncedFilters)}`;
  }, [page, rowsPerPage, debouncedFilters]);

  const clearLoanCache = useCallback(() => {
    cacheRef.current.clear();
  }, []);

  // Debounce filter changes, then restart from the first result page.
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedFilters(filters);
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [filters]);

  useEffect(() => {
    if (showLoan || isEdit) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
  }, [showLoan, isEdit]);

  const fetchApplications = useCallback(
    async ({ force = false } = {}) => {
      if (abortRef.current) abortRef.current.abort();
      abortRef.current = null;

      // ✅ Cache hit -> return immediately unless forced refresh
      if (!force && cacheRef.current.has(cacheKey)) {
        const cached = cacheRef.current.get(cacheKey) || {};
        const cachedContent = Array.isArray(cached.content) ? cached.content : [];
        setApplicationData(cachedContent);
        setTotalPages(Number(cached.totalPages) || 1);
        setTotalElements(Number(cached.totalElements) || 0);
        setLoading(false);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        setLoading(true);

        const res = await axiosAPI.get("/admin/loans", {
          params: {
            page,
            size: rowsPerPage,
            search: debouncedFilters.search,
            status: debouncedFilters.status,
          },
          signal: controller.signal,
        });

        const data = res.data || {};
        const content = Array.isArray(data.content) ? data.content : [];

        setApplicationData(content);
        setTotalPages(Number(data.totalPages) || 1);
        setTotalElements(Number(data.totalElements) || 0);

        // cache full response meta
        cacheRef.current.set(cacheKey, {
          content,
          totalPages: Number(data.totalPages) || 1,
          totalElements: Number(data.totalElements) || 0,
        });
      } catch (error) {
        if (error?.name === "CanceledError" || error?.code === "ERR_CANCELED") return;

        console.error("Error fetching applications:", error);
        setApplicationData([]);
        setTotalPages(1);
        setTotalElements(0);
      } finally {
        if (abortRef.current === controller) setLoading(false);
      }
    },
    [cacheKey, debouncedFilters, page, rowsPerPage]
  );

  useEffect(() => {
    fetchApplications();
  }, [fetchApplications]);

  // cleanup inflight request on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const getStatusBadge = (status) => {
    const normalized = (status ?? "").toUpperCase();

    const styles = {
      PENDING: "bg-gray-100 text-gray-700 border-gray-200",
      APPROVED: "bg-black text-white border-black",
      COMPLETED: "bg-green-100 text-green-700 border-green-200",
      REJECTED: "bg-red-100 text-red-700 border-red-200",
    };

    return styles[normalized] || styles.PENDING;
  };

  const handleUpdateLoan = async () => {
    if (isUpdatingLoan) return;

    try {
      setIsUpdatingLoan(true);
      await axiosAPI.put(`/admin/loans/${selectedApp.fileNumber}`, loanUpdatePayload);

      toast({
        title: "Success",
        description: "Loan updated successfully",
      });

      // ✅ ensure refreshed data is not served from stale cache
      clearLoanCache();
      await fetchApplications({ force: true });

      setIsEdit(false);
    } catch (error) {
      console.error("Update failed:", error);
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          error.response?.data?.detail ||
          "Failed to update loan",
        variant: "destructive",
      });
    }
    finally {
      setIsUpdatingLoan(false);
    }
  };

  const startIndex = totalElements === 0 ? 0 : (page - 1) * rowsPerPage + 1;
  const endIndex = Math.min(page * rowsPerPage, totalElements);

  return (
    <>
      <div className="flex min-w-0 w-full min-h-screen bg-gray-50">
        <ToastContainer position="top-right" autoClose={3000} />
        <div className="min-w-0 flex-1">
          <div className="p-3 sm:p-4 lg:p-6">
            <div className="mb-4 sm:mb-6">
              <div>
                <h1 className="text-2xl font-bold text-black sm:text-3xl">
                  Loan Applications
                </h1>
                <p className="mt-1 text-xs text-gray-500">
                  Showing {startIndex}–{endIndex} of {totalElements}
                </p>
              </div>
            </div>

            <section className="mb-4 rounded-lg border border-gray-200 bg-white p-3 shadow-sm">
              <div className="grid grid-cols-1 items-end gap-3 md:grid-cols-[minmax(0,2fr)_minmax(180px,1fr)_auto]">
                <label className="space-y-0.5 text-xs font-medium text-gray-600">
                  Search loans
                  <Input
                    className="text-xs"
                    value={filters.search}
                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                    placeholder="Search loan"
                    aria-label="Search loan applications"
                  />
                </label>
                <label className="space-y-0.5 text-xs font-medium text-gray-600">
                  Status
                  <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    aria-label="Filter by status"
                    className="h-8 w-full rounded-md border border-gray-200 bg-white px-2.5 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-black/20"
                  >
                    <option value="">All statuses</option>
                    <option value="PENDING">Pending</option>
                    <option value="APPROVED">Approved</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => setFilters(EMPTY_FILTERS)}
                  className="inline-flex h-8 items-center justify-center whitespace-nowrap !px-3 !py-0 !text-xs leading-none rounded-md border border-gray-300 bg-white font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/20"
                >
                  Clear filters
                </button>
              </div>
            </section>

            {/* ===================== MOBILE LIST (cards) ===================== */}
            {loading ? (
              <div className="md:hidden space-y-3">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="w-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                        <div className="mt-2 h-3 w-32 bg-gray-100 rounded animate-pulse" />
                        <div className="mt-2 h-3 w-40 bg-gray-100 rounded animate-pulse" />
                      </div>
                      <div className="shrink-0">
                        <div className="h-6 w-20 bg-gray-200 rounded-full animate-pulse" />
                        <div className="mt-2 h-4 w-24 bg-gray-200 rounded animate-pulse" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="md:hidden space-y-3">
                {applicationData.map((app) => (
                  <button
                    key={app.fileNumber}
                    type="button"
                    className="w-full text-left rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition active:scale-[0.99] hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-black/20"
                    onClick={() => {
                      setSelectedApp(app);
                      setShowLoan(true);
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-gray-900">
                          {app.fileNumber?.slice(0, 8)}
                        </p>
                        <p className="mt-1 text-xs text-gray-600 truncate">
                          {app.customer?.name}
                        </p>
                        <p className="mt-1 text-[11px] text-gray-500 break-all">
                          NIC: {app.customer?.nic}
                        </p>
                      </div>

                      <div className="min-w-0 max-w-[46%] shrink-0 text-right">
                        <span
                          className={`inline-flex rounded-full border px-2 py-1 text-[10px] font-semibold ${getStatusBadge(
                            app.status
                          )}`}
                        >
                          {(app.status || "").toUpperCase()}
                        </span>
                        <p className="mt-2 break-words text-xs font-semibold text-gray-900">
                          {formatLKR(app.amount)}
                        </p>
                        <p className="mt-1 break-words text-[11px] text-gray-500">
                          {formatLoanDateTime(app.createdAt)}
                        </p>
                      </div>
                    </div>

                    {app.enteredBy?.firstName && (
                      <p className="mt-3 text-[11px] text-gray-500">
                        Entered by:{" "}
                        <span className="text-gray-700 font-medium">
                          {app.enteredBy?.firstName} {app.enteredBy?.lastName}
                        </span>
                      </p>
                    )}
                  </button>
                ))}
                {applicationData.length === 0 && (
                  <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-sm text-gray-500">
                    No loan applications match these filters.
                  </p>
                )}
              </div>
            )}

            {/* ===================== TABLE (md+) ===================== */}
            <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 bg-white shadow">
              {loading ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="border-b border-gray-200 bg-gray-50">
                      <tr className="text-xs uppercase tracking-wide text-gray-600">
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Loan ID
                        </th>
                        <th className="hidden px-3 py-3 text-left sm:table-cell sm:px-4 md:px-6 md:py-4">
                          Loan Date
                        </th>
                        <th className="hidden px-3 py-3 text-left lg:table-cell lg:px-6 lg:py-4">
                          Applicant NIC
                        </th>
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Name
                        </th>
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Amount
                        </th>
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Status
                        </th>
                        <th className="hidden px-3 py-3 text-left lg:table-cell lg:px-6 lg:py-4">
                          Entered By
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {[...Array(5)].map((_, i) => (
                        <tr key={i} className="border-t">
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
                          </td>
                          <td className="hidden px-3 py-3 sm:table-cell sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                          </td>
                          <td className="hidden px-3 py-3 lg:table-cell lg:px-6 lg:py-4 text-xs sm:text-sm">
                            <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                          </td>
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
                          </td>
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            <div className="h-4 w-24 bg-gray-200 rounded animate-pulse" />
                          </td>
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4">
                            <div className="h-6 w-20 bg-gray-200 rounded-full animate-pulse" />
                          </td>
                          <td className="hidden px-3 py-3 lg:table-cell lg:px-6 lg:py-4 text-xs sm:text-sm">
                            <div className="h-4 w-32 bg-gray-200 rounded animate-pulse" />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px]">
                    <thead className="border-b border-gray-200 bg-gray-50">
                      <tr className="text-xs uppercase tracking-wide text-gray-600">
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Loan ID
                        </th>
                        <th className="hidden px-3 py-3 text-left sm:table-cell sm:px-4 md:px-6 md:py-4">
                          Loan Date
                        </th>
                        <th className="hidden px-3 py-3 text-left lg:table-cell lg:px-6 lg:py-4">
                          Applicant NIC
                        </th>
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Name
                        </th>
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Amount
                        </th>
                        <th className="px-3 py-3 text-left sm:px-4 md:px-6 md:py-4">
                          Status
                        </th>
                        <th className="hidden px-3 py-3 text-left lg:table-cell lg:px-6 lg:py-4">
                          Entered By
                        </th>
                      </tr>
                    </thead>

                    <tbody>
                      {applicationData.map((app) => (
                        <tr
                          key={app.fileNumber}
                          className="cursor-pointer border-t transition hover:bg-gray-50"
                          onClick={() => {
                            setSelectedApp(app);
                            setShowLoan(true);
                          }}
                        >
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            {app.fileNumber?.slice(0, 8)}
                          </td>
                          <td className="hidden px-3 py-3 sm:table-cell sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            {formatLoanDateTime(app.createdAt)}
                          </td>
                          <td className="hidden px-3 py-3 lg:table-cell lg:px-6 lg:py-4 text-xs sm:text-sm">
                            {app.customer?.nic}
                          </td>
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            {app.customer?.name}
                          </td>
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4 text-xs sm:text-sm">
                            {formatLKR(app.amount)}
                          </td>
                          <td className="px-3 py-3 sm:px-4 md:px-6 md:py-4">
                            <span
                              className={`inline-flex rounded-full border px-2 py-1 text-xs ${getStatusBadge(
                                app.status
                              )}`}
                            >
                              {(app.status || "").toUpperCase()}
                            </span>
                          </td>
                          <td className="hidden px-3 py-3 lg:table-cell lg:px-6 lg:py-4 text-xs sm:text-sm">
                            {app.enteredBy?.firstName} {app.enteredBy?.lastName}
                          </td>
                        </tr>
                      ))}
                      {applicationData.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-4 py-10 text-center text-sm text-gray-500">
                            No loan applications match these filters.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination */}
              {!loading && totalPages > 1 && (
                <div className="flex items-center justify-between border-t bg-gray-50 px-4 py-3">
                  <p className="text-xs text-gray-500">
                    Page {page} of {totalPages}
                  </p>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page === 1}
                      className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      disabled={page === totalPages}
                      className="rounded-lg bg-black px-3 py-2 text-xs font-medium text-white disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile pagination */}
            {!loading && totalPages > 1 && (
              <div className="md:hidden mt-4 flex items-center justify-between rounded-xl border border-gray-200 bg-white p-3">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-700 disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="text-xs text-gray-500">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="rounded-lg bg-black px-3 py-2 text-xs font-medium text-white disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}

            {/* LOAN DETAIL SECTION (unchanged) */}
            {showLoan && selectedApp && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-3 sm:p-4">
                <div className="relative w-full max-w-6xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl">
                  <button
                    onClick={() => {
                      setShowLoan(false);
                      setSelectedApp(null);
                      setIsEdit(false);
                    }}
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 text-gray-500 hover:text-black transition"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>

                  <div className="px-4 py-4 sm:px-8 sm:py-6 border-b bg-gray-50 rounded-t-2xl">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
                      Loan Details
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                      File #{selectedApp.fileNumber?.slice(0, 8)}
                    </p>
                  </div>

                  <LoanDetailsPaymentPanel
                    key={selectedApp.id || selectedApp.fileNumber}
                    loan={selectedApp}
                    onEdit={() => {
                      setLoanUpdatePayload({
                        amount: selectedApp.amount || "",
                        decisionNote: selectedApp.decisionNote || "",
                        documentCharge: selectedApp.documentCharge || "",
                        interestRate: selectedApp.interestRate || "",
                        installment: selectedApp.noOfInstallments || "",
                        status: selectedApp.status || "PENDING",
                      });
                      setIsEdit(true);
                    }}
                  />
                </div>
              </div>
            )}

            {/* EDIT LOAN MODAL (unchanged) */}
            {isEdit && (
              <div
                className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4"
                onClick={() => setIsEdit(false)}
              >
                <div
                  className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-4 sm:p-8"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={() => setIsEdit(false)}
                    className="absolute top-3 right-3 sm:top-4 sm:right-4 text-gray-500 hover:text-black"
                  >
                    <XCircle className="w-6 h-6" />
                  </button>

                  <h2 className="text-lg sm:text-xl font-bold mb-4 sm:mb-6">
                    Update Loan Information
                  </h2>

                  <div className="space-y-4">
                    <div className="flex flex-col gap-2">
                      <Label>Loan Amount</Label>
                      <Input
                        type="number"
                        value={loanUpdatePayload.amount}
                        onChange={(e) =>
                          setLoanUpdatePayload({
                            ...loanUpdatePayload,
                            amount: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Document Charge</Label>
                      <Input
                        type="number"
                        value={loanUpdatePayload.documentCharge}
                        onChange={(e) =>
                          setLoanUpdatePayload({
                            ...loanUpdatePayload,
                            documentCharge: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Interest Rate (%)</Label>
                      <Input
                        type="number"
                        value={loanUpdatePayload.interestRate}
                        onChange={(e) =>
                          setLoanUpdatePayload({
                            ...loanUpdatePayload,
                            interestRate: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Installments</Label>
                      <Input
                        type="number"
                        value={loanUpdatePayload.installment}
                        onChange={(e) =>
                          setLoanUpdatePayload({
                            ...loanUpdatePayload,
                            installment: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Status</Label>
                      <select
                        disabled={!canEditLoanStatus}
                        className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm 
                          focus:outline-none focus:ring-2 focus:ring-black focus:border-black 
                          disabled:opacity-50"
                        value={loanUpdatePayload.status}
                        onChange={(e) =>
                          setLoanUpdatePayload({
                            ...loanUpdatePayload,
                            status: e.target.value,
                          })
                        }
                      >
                        <option value="PENDING">PENDING</option>
                        <option value="APPROVED">APPROVED</option>
                        <option value="REJECTED">REJECTED</option>
                        {loanUpdatePayload.status === "COMPLETED" && (
                          <option value="COMPLETED">COMPLETED</option>
                        )}
                      </select>
                      {!isSuperAdmin && selectedApp?.status?.toUpperCase() === "PENDING" && (
                        <p className="text-xs text-gray-500">
                          Pending loans can be approved or rejected by admins.
                        </p>
                      )}
                      {!isSuperAdmin && selectedApp?.status?.toUpperCase() !== "PENDING" && (
                        <p className="text-xs text-gray-500">
                          Only the Super Admin can change this loan's status.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <Label>Decision Note (Optional)</Label>
                      <Textarea
                        value={loanUpdatePayload.decisionNote}
                        onChange={(e) =>
                          setLoanUpdatePayload({
                            ...loanUpdatePayload,
                            decisionNote: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4">
                      <button
                        onClick={() => setIsEdit(false)}
                        disabled={isUpdatingLoan}
                        className="w-full sm:w-auto px-4 py-2 rounded-lg border"
                      >
                        Cancel
                      </button>

                      <button
                        onClick={handleUpdateLoan}
                        disabled={isUpdatingLoan}
                        aria-busy={isUpdatingLoan}
                        className="w-full sm:w-auto px-6 py-2 rounded-lg bg-black text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isUpdatingLoan ? "Updating..." : "Update Loan"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default LoanApplication;
