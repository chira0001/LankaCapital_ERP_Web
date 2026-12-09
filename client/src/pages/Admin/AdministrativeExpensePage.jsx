import React, { useState, useEffect, useRef } from 'react';
import { Helmet } from 'react-helmet';
import { Calendar, FileText, Undo2, Trash2 } from 'lucide-react';
import { Button } from '@/component/ui/button';
import axiosAPI from '@/api/axiosAPI';
import CreatableSelect from "react-select/creatable";
import { ToastContainer, toast } from 'react-toastify';
import { useAdminMenuAccess } from '@/lib/adminMenuAccess';
import ActionConfirmationDialog from '@/component/ui/ActionConfirmationDialog';

const formatLKR = (amount) =>
  new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR'
  }).format(amount || 0);

const StatusBadge = ({ status }) => {
  const styles = {
    APPROVED: "bg-emerald-100 text-emerald-700 border-emerald-200",
    REJECTED: "bg-red-100 text-red-700 border-red-200",
    PENDING: "bg-amber-100 text-amber-700 border-amber-200"
  };

  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${styles[status]}`}>
      {status}
    </span>
  );
};

const AdministrativeExpensePage = () => {
  const { isSuperAdmin } = useAdminMenuAccess();
  const [administrativeExpenseData, setAdministrativeExpenseData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [requesterFilter, setRequesterFilter] = useState("");
  const [debouncedRequesterFilter, setDebouncedRequesterFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const expenseCacheRef = useRef(new Map());
  const expenseAbortRef = useRef(null);

  const [isRowClicked, setIsRowClicked] = useState(false);
  const [administrativeExpenseInfo, setAdministrativeExpenseInfo] = useState(null);
  const [isEdit, setIsEdit] = useState(false);
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isAddingExpense, setIsAddingExpense] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState(null);

  const [administrativeExpenseCategoryDetails, setAdministrativeExpenseCategoryDetails] = useState([]);
  const [newCategory, setNewCategory] = useState("");

  const [administrativeExpenseUpdatePayload, setAdministrativeExpenseUpdatePayload] = useState({
    amount: "",
    narration: "",
    categoryId: ""
  });

  const [administrativeExpenseAddPayload, setAdministrativeExpenseAddPayload] = useState({
    amount: "",
    narration: "",
    categoryId: "",
    expenseDate: new Date().toISOString().slice(0, 10)
  });

  useEffect(() => {
    fetchAdministrativeExpenseCategories();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedRequesterFilter(requesterFilter);
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [requesterFilter]);

  useEffect(() => {
    fetchAdministrativeExpense();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, debouncedRequesterFilter, dateFilter]);

  const options = administrativeExpenseCategoryDetails.map(cat => ({
    value: cat.id,
    label: cat.categoryName
  }));

  function clearExpenseCache() {
    expenseCacheRef.current.clear();
  }

  async function fetchAdministrativeExpense({ force = false } = {}) {
    const cacheKey = `${currentPage}:10:${debouncedRequesterFilter}:${dateFilter}`;
    if (!force && expenseCacheRef.current.has(cacheKey)) {
      const cached = expenseCacheRef.current.get(cacheKey);
      setAdministrativeExpenseData(cached.content);
      setTotalRecords(cached.totalElements);
      setTotalPages(cached.totalPages);
      setLoading(false);
      return;
    }

    if (expenseAbortRef.current) expenseAbortRef.current.abort();
    const controller = new AbortController();
    expenseAbortRef.current = controller;
    setLoading(true);
    try {
      const res = await axiosAPI.get("/admin/administrative-expenses", {
        params: {
          page: currentPage,
          requester: debouncedRequesterFilter || undefined,
          date: dateFilter || undefined
        },
        signal: controller.signal
      });
      const data = res.data || {};
      const content = Array.isArray(data.content) ? data.content : [];
      const totalElements = Number(data.totalElements) || 0;
      const pages = Math.max(Number(data.totalPages) || 1, 1);

      setAdministrativeExpenseData(content);
      setTotalRecords(totalElements);
      setTotalPages(pages);
      expenseCacheRef.current.set(cacheKey, { content, totalElements, totalPages: pages });
      if (currentPage > pages) {
        setCurrentPage(pages);
      }
    } catch (e) {
      if (e?.name !== "CanceledError" && e?.code !== "ERR_CANCELED") {
        console.log(e);
        setAdministrativeExpenseData([]);
        setTotalRecords(0);
        setTotalPages(1);
      }
    } finally {
      if (expenseAbortRef.current === controller) setLoading(false);
    }
  }

  async function fetchAdministrativeExpenseCategories() {
    try {
      const res = await axiosAPI.get("/admin/administrative-expense-categories");
      setAdministrativeExpenseCategoryDetails(res.data);
    } catch (e) {
      console.log(e);
    }
  }

  const updateAdministrativeExpenseRequest = async (id) => {
    try {
      setActionLoadingId({ action: "save", id });

      let categoryId = administrativeExpenseUpdatePayload.categoryId;

      if (newCategory.trim() !== "") {
        const categoryRes = await axiosAPI.post(
          `/admin/administrative-expense-categories?newCategory=${newCategory}`
        );
        categoryId = categoryRes.data;
        await fetchAdministrativeExpenseCategories();
      }

      const finalPayload = {
        amount: administrativeExpenseUpdatePayload.amount,
        narration: administrativeExpenseUpdatePayload.narration,
        category: categoryId
      };

      await axiosAPI.put(`/admin/administrative-expenses/${id}`, finalPayload);

      clearExpenseCache();
      await fetchAdministrativeExpense({ force: true });
      setIsEdit(false);
      setIsRowClicked(false);
      setNewCategory("");
    } catch (e) {
      console.log(e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const openAddExpense = () => {
    setNewCategory("");
    setAdministrativeExpenseAddPayload({
      amount: "",
      narration: "",
      categoryId: "",
      expenseDate: new Date().toISOString().slice(0, 10)
    });
    setIsAddExpenseOpen(true);
  };

  const addAdministrativeExpense = async () => {
    const amount = Number(administrativeExpenseAddPayload.amount);
    if (!amount || amount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (!administrativeExpenseAddPayload.narration.trim()) {
      toast.error("Enter a narration");
      return;
    }
    if (!administrativeExpenseAddPayload.expenseDate) {
      toast.error("Select the expense date");
      return;
    }
    if (!administrativeExpenseAddPayload.categoryId && !newCategory.trim()) {
      toast.error("Select or enter a category");
      return;
    }

    try {
      setIsAddingExpense(true);
      let categoryId = administrativeExpenseAddPayload.categoryId;

      if (newCategory.trim()) {
        const categoryRes = await axiosAPI.post(
          `/admin/administrative-expense-categories?newCategory=${encodeURIComponent(newCategory.trim())}`
        );
        categoryId = categoryRes.data;
        await fetchAdministrativeExpenseCategories();
      }

      await axiosAPI.post("/admin/administrative-expenses", {
        amount,
        narration: administrativeExpenseAddPayload.narration.trim(),
        category: categoryId,
        expenseDate: administrativeExpenseAddPayload.expenseDate
      });

      clearExpenseCache();
      await fetchAdministrativeExpense({ force: true });
      setIsAddExpenseOpen(false);
      setNewCategory("");
      toast.success("Administrative expense added");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to add administrative expense");
    } finally {
      setIsAddingExpense(false);
    }
  };

  const approve = async (id) => {
    try {
      setActionLoadingId({ action: "approve", id });
      await axiosAPI.put(`/admin/administrative-expenses/approve/${id}`);
      clearExpenseCache();
      await fetchAdministrativeExpense({ force: true });
    } catch (e) {
      console.log(e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const reject = async (id) => {
    try {
      setActionLoadingId({ action: "reject", id });
      await axiosAPI.put(`/admin/administrative-expenses/reject/${id}`);
      clearExpenseCache();
      await fetchAdministrativeExpense({ force: true });
    } catch (e) {
      console.log(e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const undo = async (id) => {
    try {
      setActionLoadingId({ action: "undo", id });
      const username = localStorage.getItem("username");
      await axiosAPI.put(`/admin/administrative-expenses/undo/${id}/${username}`);
      clearExpenseCache();
      await fetchAdministrativeExpense({ force: true });
    } catch (e) {
      console.log(e);
    } finally {
      setActionLoadingId(null);
    }
  };

  const deleteApprovedExpense = async (id) => {
    try {
      setActionLoadingId({ action: "delete", id });
      await axiosAPI.delete(`/admin/administrative-expenses/${id}`);
      clearExpenseCache();
      await fetchAdministrativeExpense({ force: true });
      setExpenseToDelete(null);
      toast.success("Administrative expense deleted");
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to delete administrative expense");
    } finally {
      setActionLoadingId(null);
    }
  };

  const openDetails = (record) => {
    setAdministrativeExpenseInfo(record);
    setAdministrativeExpenseUpdatePayload({
      amount: record.amount,
      narration: record.narration,
      categoryId: record.administrativeExpenseCategory?.id
    });
    setIsRowClicked(true);
  };

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="min-h-screen bg-slate-50 p-3 sm:p-4 lg:p-6">
        <header className="max-w-7xl mx-auto mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-end border-b pb-4">
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
            Administrative Expense Request
          </h1>

          <Button
            onClick={openAddExpense}
            className="w-full sm:w-auto bg-blue-600 text-white hover:bg-blue-700"
          >
            Add Expense
          </Button>
        </header>

        <div className="lg:mx-auto lg:max-w-7xl mb-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-3 shadow-sm sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end sm:p-4">
          <label className="block">
            <span className="text-xs font-bold text-slate-500">Requester</span>
            <input
              type="search"
              value={requesterFilter}
              onChange={(e) => setRequesterFilter(e.target.value)}
              placeholder="Filter by requester name"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <label className="block">
            <span className="text-xs font-bold text-slate-500">Expense date</span>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => { setDateFilter(e.target.value); setCurrentPage(1); }}
              className="date-input mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal"
            />
          </label>
          <button
            type="button"
            onClick={() => { setRequesterFilter(""); setDateFilter(""); setCurrentPage(1); }}
            className="rounded border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            Clear filters
          </button>
        </div>

        <div className="lg:mx-auto lg:max-w-7xl md:hidden space-y-3">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 rounded-full border-4 border-gray-200 border-t-black animate-spin" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900">
                      Loading Administrative Expense Information
                    </p>
                    <p className="text-xs text-gray-500">
                      Please wait while we fetch the latest data...
                    </p>
                  </div>
                </div>

                {/* simple skeleton */}
                <div className="mt-6 space-y-3">
                  <div className="h-4 w-3/4 bg-gray-100 rounded animate-pulse" />
                  <div className="h-4 w-full bg-gray-100 rounded animate-pulse" />
                  <div className="h-4 w-5/6 bg-gray-100 rounded animate-pulse" />
                  <div className="h-10 w-full bg-gray-100 rounded-lg animate-pulse mt-2" />
                </div>
              </div>
            </div>
          ) : (
            administrativeExpenseData.map((record) => (
              <div
                key={record.id}
                className="rounded-xl border border-gray-200 bg-white shadow p-3"
                onClick={() => openDetails(record)}
                role="button"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span>{new Date(record.dateTime).toLocaleDateString()}</span>
                    </div>

                    <p className="mt-1 text-sm font-semibold text-slate-900 truncate">
                      {record.requestEmployee?.firstName} {record.requestEmployee?.lastName}
                    </p>

                    <p className="mt-1 text-xs text-slate-600 break-words">
                      {record.narration}
                    </p>

                    <p className="mt-2 text-xs text-slate-500">
                      Category:{" "}
                      <span className="text-slate-800 font-medium">
                        {record.administrativeExpenseCategory?.categoryName || "—"}
                      </span>
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-mono font-semibold text-sm sm:text-base">
                      {formatLKR(record.amount)}
                    </p>
                    <div className="mt-1 flex justify-end">
                      <StatusBadge status={record.request} />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-3 flex justify-end gap-2">
                  {record.request === "PENDING" ? (
                    <div className="flex flex-wrap justify-end gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); approve(record.id); }}
                        className="px-3 py-1.5 text-xs bg-emerald-50 text-emerald-700 rounded"
                      >
                        {actionLoadingId?.action === "approve" && actionLoadingId?.id === record.id
                          ? "Approving..."
                          : "Approve"}
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); reject(record.id); }}
                        className="px-3 py-1.5 text-xs bg-red-50 text-red-700 rounded"
                      >
                        {actionLoadingId?.action === "reject" && actionLoadingId?.id === record.id
                          ? "Rejecting..."
                          : "Reject"}
                      </button>
                    </div>
                  ) : record.request === "APPROVED" && isSuperAdmin ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); setExpenseToDelete(record.id); }}
                      className="px-3 py-1.5 text-xs bg-red-50 text-red-700 rounded"
                    >
                      <Trash2 className="w-3 h-3 inline mr-1" />
                      {actionLoadingId?.action === "delete" && actionLoadingId?.id === record.id
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  ) : record.request === "REJECTED" ? (
                    <button
                      onClick={(e) => { e.stopPropagation(); undo(record.id); }}
                      className="px-3 py-1.5 text-xs bg-slate-100 rounded"
                    >
                      <Undo2 className="w-3 h-3 inline mr-1" />
                      {actionLoadingId?.action === "undo" && actionLoadingId?.id === record.id
                        ? "Undoing..."
                        : "Undo"}
                    </button>
                  ) : null}
                </div>
              </div>
            )))
          }
        </div>

        <div className="hidden md:block overflow-hidden rounded-xl border border-gray-200 bg-white shadow lg:mx-auto lg:max-w-7xl">
          {loading ? (
            <table className="w-full">
              <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Requester</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3">Narration</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3 text-center">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="animate-pulse">
                    <td className="px-6 py-4">
                      <div className="h-4 w-24 rounded bg-gray-100" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-32 rounded bg-gray-100" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="ml-auto h-4 w-24 rounded bg-gray-100" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-48 rounded bg-gray-100" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="h-4 w-28 rounded bg-gray-100" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="mx-auto h-6 w-20 rounded-full bg-gray-100" />
                    </td>
                    <td className="px-6 py-4">
                      <div className="ml-auto h-8 w-24 rounded bg-gray-100" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div>
              <table className="w-full">
                <thead className="bg-slate-50 border-b text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Requester</th>
                    <th className="px-6 py-3 text-right">Amount</th>
                    <th className="px-6 py-3">Narration</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3 text-center">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y">
                  {administrativeExpenseData.map((record) => (
                    <tr
                      key={record.id}
                      className="hover:bg-slate-100 cursor-pointer"
                      onClick={() => openDetails(record)}
                    >
                      <td className="px-6 py-4 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400" />
                        {new Date(record.dateTime).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-4 text-xs font-medium">
                        {record.requestEmployee?.firstName} {record.requestEmployee?.lastName}
                      </td>

                      <td className="px-6 py-4 text-right font-mono font-semibold">
                        {formatLKR(record.amount)}
                      </td>

                      <td className="px-6 py-4">{record.narration}</td>

                      <td className="px-6 py-4">
                        {record.administrativeExpenseCategory?.categoryName || "—"}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <StatusBadge status={record.request} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        {record.request === "PENDING" ? (
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={(e) => { e.stopPropagation(); approve(record.id); }}
                              className="px-3 py-1 text-xs bg-emerald-50 text-emerald-700 rounded"
                            >
                              {actionLoadingId?.action === "approve" && actionLoadingId?.id === record.id
                                ? "Approving..."
                                : "Approve"}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); reject(record.id); }}
                              className="px-3 py-1 text-xs bg-red-50 text-red-700 rounded"
                            >
                              {actionLoadingId?.action === "reject" && actionLoadingId?.id === record.id
                                ? "Rejecting..."
                                : "Reject"}
                            </button>
                          </div>
                        ) : record.request === "APPROVED" && isSuperAdmin ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); setExpenseToDelete(record.id); }}
                            className="px-3 py-1 text-xs bg-red-50 text-red-700 rounded"
                          >
                            <Trash2 className="w-3 h-3 inline mr-1" />
                            {/* {actionLoadingId?.action === "delete" && actionLoadingId?.id === record.id
                              ? "Deleting..."
                              : "Delete"} */}
                          </button>
                        ) : record.request === "REJECTED" ? (
                          <button
                            onClick={(e) => { e.stopPropagation(); undo(record.id); }}
                            className="px-3 py-1 text-xs bg-slate-100 rounded"
                          >
                            <Undo2 className="w-3 h-3 inline mr-1" />
                            {actionLoadingId?.action === "undo" && actionLoadingId?.id === record.id
                              ? "Undoing..."
                              : "Undo"}
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {!loading && (
          <div className="lg:mx-auto lg:max-w-7xl mt-4 flex flex-col gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-600">
              {totalRecords === 0
                ? "No expenses found"
                : `Showing ${(currentPage - 1) * 10 + 1}-${Math.min(currentPage * 10, totalRecords)} of ${totalRecords} expenses`}
            </p>
            <div className="flex items-center justify-between gap-3 sm:justify-end">
              <button
                type="button"
                onClick={() => setCurrentPage(page => Math.max(page - 1, 1))}
                disabled={currentPage === 1}
                className="rounded border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
              >
                Previous
              </button>
              <span className="text-sm text-slate-600">Page {currentPage} of {totalPages}</span>
              <button
                type="button"
                onClick={() => setCurrentPage(page => Math.min(page + 1, totalPages))}
                disabled={currentPage >= totalPages}
                className="rounded bg-slate-800 px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}

        {/* DETAILS DRAWER */}
        {isRowClicked && administrativeExpenseInfo && (
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-sm"
            onClick={() => setIsRowClicked(false)}
          >
            <div
              className="w-full max-w-none sm:max-w-md bg-white h-full shadow-2xl p-4 sm:p-6 overflow-y-auto animate-slide-in"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between mb-6">
                <h2 className="font-semibold text-lg">Administrative Expense Details</h2>
                {/* <h2 className="font-semibold text-lg">Administrative Expense Details</h2> */}
                <button onClick={() => setIsRowClicked(false)}>✕</button>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs text-slate-400">Date</p>
                  <p>{new Date(administrativeExpenseInfo.dateTime).toLocaleDateString()}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Amount</p>
                  <p className="font-bold text-lg">{formatLKR(administrativeExpenseInfo.amount)}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Narration</p>
                  <p>{administrativeExpenseInfo.narration}</p>
                </div>

                <div>
                  <p className="text-xs text-slate-400">Requested Employee</p>
                  <p>
                    {administrativeExpenseInfo.requestEmployee.firstName} {administrativeExpenseInfo.requestEmployee.lastName}
                    <br />
                    <span>{administrativeExpenseInfo.requestEmployee.nic}</span>
                  </p>
                </div>

                {administrativeExpenseInfo.updatedEmployee.email !== "" &&
                  <div>
                    <p className="text-xs text-slate-400">Updated Employee</p>
                    <p>
                      {administrativeExpenseInfo.updatedEmployee.firstName} {administrativeExpenseInfo.updatedEmployee.lastName}
                      <br />
                      <span>{administrativeExpenseInfo.updatedEmployee.nic}</span>
                    </p>
                  </div>
                }

                {administrativeExpenseInfo.approvedEmployee.email &&
                  <div>
                    <p className="text-xs text-slate-400">
                      {administrativeExpenseInfo.request == "APPROVED" ? "Approved Employee" : "Rejected Employee"}
                    </p>
                    <p>
                      {administrativeExpenseInfo.approvedEmployee.firstName} {administrativeExpenseInfo.approvedEmployee.lastName}
                      <br />
                      <span>{administrativeExpenseInfo.approvedEmployee.nic}</span>
                    </p>
                  </div>
                }

                <div>
                  <p className="text-xs text-slate-400">Category</p>
                  <p>{administrativeExpenseInfo.administrativeExpenseCategory?.categoryName}</p>
                </div>

                <div>
                  <StatusBadge status={administrativeExpenseInfo.request} />
                </div>
                {(administrativeExpenseInfo.request !== "APPROVED" || isSuperAdmin) &&
                  <button
                    onClick={() => setIsEdit(true)}
                    className="w-full bg-slate-800 text-white py-2 rounded hover:bg-slate-900"
                  >
                    Edit Request
                  </button>
                }
              </div>
            </div>
          </div>
        )}

        {/* ADD EXPENSE MODAL */}
        {isAddExpenseOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-3 sm:p-4">
            <div className="bg-white rounded-xl shadow-xl p-4 sm:p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="text-lg font-semibold mb-4">Add Administrative Expense</h2>

              <div className="space-y-4">
                <label className="block">
                  <span className="text-sm text-slate-500">Expense date</span>
                  <input
                    type="date"
                    value={administrativeExpenseAddPayload.expenseDate}
                    onChange={(e) => setAdministrativeExpenseAddPayload(prev => ({ ...prev, expenseDate: e.target.value }))}
                    className="mt-1 w-full border rounded px-3 py-2"
                  />
                </label>

                <label className="block">
                  <span className="text-sm text-slate-500">Amount</span>
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={administrativeExpenseAddPayload.amount}
                    onChange={(e) => setAdministrativeExpenseAddPayload(prev => ({ ...prev, amount: e.target.value }))}
                    className="mt-1 w-full border rounded px-3 py-2"
                    placeholder="0.00"
                  />
                </label>

                <label className="block">
                  <span className="text-sm text-slate-500">Narration</span>
                  <textarea
                    value={administrativeExpenseAddPayload.narration}
                    onChange={(e) => setAdministrativeExpenseAddPayload(prev => ({ ...prev, narration: e.target.value }))}
                    className="mt-1 w-full border rounded px-3 py-2"
                    placeholder="Describe the expense"
                  />
                </label>

                <div>
                  <span className="text-sm text-slate-500">Category</span>
                  <CreatableSelect
                    className="mt-1"
                    options={options}
                    value={newCategory
                      ? { value: "new-category", label: newCategory }
                      : options.find(option => option.value === administrativeExpenseAddPayload.categoryId) || null}
                    onChange={(selectedOption) => {
                      if (selectedOption?.__isNew__) {
                        setNewCategory(selectedOption.label);
                        setAdministrativeExpenseAddPayload(prev => ({ ...prev, categoryId: "" }));
                      } else {
                        setNewCategory("");
                        setAdministrativeExpenseAddPayload(prev => ({ ...prev, categoryId: selectedOption?.value || "" }));
                      }
                    }}
                    placeholder="Select or type category"
                    menuPortalTarget={document.body}
                    menuPosition="fixed"
                    menuPlacement="auto"
                    maxMenuHeight={200}
                    styles={{ menuPortal: (base) => ({ ...base, zIndex: 60 }) }}
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4">
                  <button
                    onClick={() => { setIsAddExpenseOpen(false); setNewCategory(""); }}
                    disabled={isAddingExpense}
                    className="px-4 py-2 border rounded w-full sm:w-auto"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={addAdministrativeExpense}
                    disabled={isAddingExpense}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-60 w-full sm:w-auto"
                  >
                    {isAddingExpense ? "Adding..." : "Add Expense"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EDIT MODAL */}
        {isEdit && administrativeExpenseInfo && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-3 sm:p-4">
            <div className="bg-white rounded-xl shadow-xl p-4 sm:p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
              <h2 className="text-lg font-semibold mb-4">Edit Administrative Expense Request</h2>
              {/* <h2 className="text-lg font-semibold mb-4">Edit Administrative Expense</h2> */}

              <div className="space-y-4">
                <span className='text-sm text-slate-400'>Amount</span>
                <input
                  type="number"
                  value={administrativeExpenseUpdatePayload.amount}
                  onChange={(e) =>
                    setAdministrativeExpenseUpdatePayload(prev => ({ ...prev, amount: e.target.value }))
                  }
                  className="w-full border rounded px-3 py-2"
                />

                <span className='text-sm text-slate-400'>Narration</span>
                <textarea
                  value={administrativeExpenseUpdatePayload.narration}
                  onChange={(e) =>
                    setAdministrativeExpenseUpdatePayload(prev => ({ ...prev, narration: e.target.value }))
                  }
                  className="w-full border rounded px-3 py-2 h-fit"
                />

                <span className='text-sm text-slate-400'>
                  Current Category :{" "}
                  <span className='text-slate-700 font-bold'>
                    {administrativeExpenseInfo.administrativeExpenseCategory?.categoryName || "Not assigned"}
                  </span>
                </span>

                <CreatableSelect
                  options={options}
                  value={newCategory
                    ? { value: "new-category", label: newCategory }
                    : options.find(option => option.value === administrativeExpenseUpdatePayload.categoryId) || null}
                  onChange={(selectedOption) => {
                    if (selectedOption.__isNew__) {
                      setNewCategory(selectedOption.label);
                      setAdministrativeExpenseUpdatePayload(prev => ({
                        ...prev,
                        categoryId: null
                      }));
                    } else {
                      setAdministrativeExpenseUpdatePayload(prev => ({
                        ...prev,
                        categoryId: selectedOption.value
                      }));
                      setNewCategory("");
                    }
                  }}
                  placeholder="Select or type category"
                  menuPortalTarget={document.body}
                  menuPosition="fixed"
                  menuPlacement="auto"
                  maxMenuHeight={200}
                  styles={{
                    menuPortal: (base) => ({ ...base, zIndex: 60 })
                  }}
                />

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-3 pt-4">
                  <button
                    onClick={() => setIsEdit(false)}
                    className="px-4 py-2 border rounded w-full sm:w-auto"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => updateAdministrativeExpenseRequest(administrativeExpenseInfo.id)}
                    className="px-4 py-2 bg-slate-800 text-white rounded w-full sm:w-auto"
                  >
                    {actionLoadingId?.action === "save"
                      ? "Saving..."
                      : "Save Changes"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>
      <ActionConfirmationDialog
        open={expenseToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setExpenseToDelete(null);
        }}
        title="Confirm Expense Deletion"
        description="Are you sure you want to delete this approved administrative expense? This cannot be undone."
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        pending={actionLoadingId?.action === "delete"}
        onConfirm={() => deleteApprovedExpense(expenseToDelete)}
      />
    </>
  );
};

export default AdministrativeExpensePage;
