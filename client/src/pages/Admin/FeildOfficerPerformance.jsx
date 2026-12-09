import React, { useState, useEffect } from 'react';
import { Helmet } from 'react-helmet';
import axiosAPI from '@/api/axiosAPI';
import { UserCheck } from 'lucide-react';
import { toast, ToastContainer } from 'react-toastify';

const formatLKR = (amount) =>
  new Intl.NumberFormat('en-LK', {
    style: 'currency',
    currency: 'LKR',
  }).format(amount || 0);

const RECORDS_PER_PAGE = 10;

const FieldOfficerPerformancePage = () => {
  const [performanceData, setPerformanceData] = useState([]);
  const [loadingOfficerPages, setLoadingOfficerPages] = useState({});
  const [todayCollection, setTodayCollection] = useState(null);
  const [loading, setLoading] = useState(true);

  const getToday = () => {
    return new Date().toISOString().split('T')[0];
  };

  const [dateParam, setDateParam] = useState({
    startDate: getToday(),
    endDate: getToday(),
  });

  useEffect(() => {
    fetchDailyCollectionDetails();
  }, []);

  useEffect(() => {
    const fetchTodayCollection = async () => {
      try {
        const response = await axiosAPI.get('/admin/dailyCollections/today-total');
        setTodayCollection(response.data);
      } catch (error) {
        console.error('Failed to fetch today collection total:', error);
        toast.error('Failed to fetch today collection total');
      }
    };

    fetchTodayCollection();
  }, []);

  async function fetchDailyCollectionDetails() {
    setLoading(true);
    try {
      const response = await axiosAPI.get('/admin/dailyCollections', {
        params: {
          startDate: dateParam.startDate,
          endDate: dateParam.endDate,
          size: RECORDS_PER_PAGE,
        },
      });

      if (!Array.isArray(response.data)) {
        throw new Error('Invalid grouped daily collections response');
      }

      setPerformanceData(response.data);
      setLoadingOfficerPages({});
    } catch (error) {
      console.error('Failed to fetch performance data:', error);
      setPerformanceData([]);
      toast.error('Failed to fetch performance data');
    } finally {
      setLoading(false);
    }
  }

  async function fetchOfficerPage(officerId, page) {
    setLoadingOfficerPages((current) => ({ ...current, [officerId]: true }));
    try {
      const response = await axiosAPI.get(`/admin/dailyCollections/officers/${officerId}`, {
        params: {
          startDate: dateParam.startDate,
          endDate: dateParam.endDate,
          page,
          size: RECORDS_PER_PAGE,
        },
      });

      if (!Array.isArray(response.data.content)) {
        throw new Error('Invalid paginated officer collections response');
      }

      setPerformanceData((current) =>
        current.map((officer) =>
          officer.officerId === officerId
            ? { ...officer, collections: response.data }
            : officer
        )
      );
    } catch (error) {
      console.error('Failed to fetch officer collections:', error);
      toast.error('Failed to fetch officer collections');
    } finally {
      setLoadingOfficerPages((current) => ({ ...current, [officerId]: false }));
    }
  }

  // ===================== LOADING SKELETON =====================
  const OfficerCardSkeleton = () => (
    <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
      {/* Officer header skeleton */}
      <div className="flex items-center gap-3 border-b bg-gray-50 p-4 animate-pulse">
        <div className="h-5 w-5 rounded bg-gray-200" />
        <div className="space-y-2">
          <div className="h-4 w-40 rounded bg-gray-200" />
          <div className="h-3 w-64 rounded bg-gray-100" />
        </div>
      </div>

      {/* Table skeleton */}
      <div className="space-y-2 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <div className="h-4 w-28 rounded bg-gray-100 animate-pulse" />
            <div className="h-4 w-20 rounded bg-gray-100 animate-pulse" />
            <div className="h-4 w-24 rounded bg-gray-100 animate-pulse" />
            <div className="h-4 w-24 rounded bg-gray-100 animate-pulse" />
            <div className="h-4 w-40 rounded bg-gray-100 animate-pulse" />
            <div className="h-4 w-24 rounded bg-gray-100 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="min-h-screen bg-gray-50 p-2 text-xs sm:p-3">
        <div className="mx-auto max-w-7xl space-y-3 sm:space-y-4 lg:space-y-5">

          {/* Header */}
          <div>
            <h1 className="mb-1 text-xl font-bold text-black sm:text-2xl">
              Field Officer Collections
            </h1>
            <p className="text-xs text-gray-600">
              View collection records grouped by Field Officer
            </p>
          </div>

          {/* Today's Total Collection */}
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 shadow-sm sm:p-5">
            <p className="text-xs font-medium text-blue-800">
              Today&apos;s Total Collection
            </p>
            <p className="mt-1 text-xl font-bold text-blue-700 sm:text-2xl">
              {todayCollection === null ? 'Loading...' : formatLKR(todayCollection)}
            </p>
          </div>

          {/* Date Filter */}
          <div className="w-1/2 flex flex-col gap-2 rounded-xl border border-gray-200 bg-white p-3 shadow sm:flex-row sm:items-end sm:gap-3 sm:p-3 lg:gap-4">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium">Start Date</label>
              <input
                type="date"
                name="startDate"
                value={dateParam.startDate}
                onChange={(e) =>
                  setDateParam((prev) => ({
                    ...prev,
                    [e.target.name]: e.target.value,
                  }))
                }
                className="date-input mt-1 rounded border px-2 py-1.5 text-xs"
              />
            </div>

            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium">End Date</label>
              <input
                type="date"
                name="endDate"
                value={dateParam.endDate}
                onChange={(e) =>
                  setDateParam((prev) => ({
                    ...prev,
                    [e.target.name]: e.target.value,
                  }))
                }
                className="date-input mt-1 rounded border px-2 py-1.5 text-xs"
              />
            </div>

            <button
              onClick={fetchDailyCollectionDetails}
              disabled={loading}
              aria-busy={loading}
              className="w-full rounded bg-black px-4 py-1.5 text-xs text-white sm:w-auto disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>

          {/* Loading — skeleton cards (header + date filter stay visible) */}
          {loading ? (
            <div className="space-y-3 sm:space-y-4">
              <div className="flex items-center gap-3 px-1">
                <div className="h-10 w-10 rounded-full border-4 border-gray-200 border-t-black animate-spin" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-900">
                    Loading collections
                  </p>
                  <p className="text-xs text-gray-500">
                    Please wait while we fetch the latest data...
                  </p>
                </div>
              </div>

              <OfficerCardSkeleton />
              <OfficerCardSkeleton />
            </div>
          ) : performanceData.length === 0 ? (
            <div className="text-center py-20 text-gray-500">
              No collection data available
            </div>
          ) : (
            <div className="space-y-3">
              {performanceData.map((data) => {
                const officerId = data.officerId;
                const collectionsPage = data.collections;
                const officerPage = collectionsPage.page;
                const officerTotalPages = collectionsPage.totalPages;
                const officerTotalElements = collectionsPage.totalElements;
                const startRecord = officerTotalElements === 0
                  ? 0
                  : (officerPage - 1) * collectionsPage.size + 1;
                const endRecord = Math.min(
                  officerPage * collectionsPage.size,
                  officerTotalElements
                );
                const firstVisiblePage = Math.max(
                  1,
                  Math.min(officerPage - 2, officerTotalPages - 4)
                );
                const visiblePages = Array.from(
                  { length: Math.min(officerTotalPages, 5) },
                  (_, index) => firstVisiblePage + index
                );

                return (
                <div
                  key={officerId}
                  className="overflow-hidden rounded-xl border bg-white shadow"
                >
                {/* Officer Header */}
                <div className="flex items-center gap-2 border-b bg-gray-50 p-4">
                  <UserCheck className="h-4 w-4 text-gray-600" />
                  <div>
                    <h3 className="text-base font-bold">
                      {data.firstName} {data.lastName}
                    </h3>
                    <p className="text-xs text-gray-500">
                      Officer ID: {officerId} | Email:{' '}
                      {data.email}
                    </p>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-100 border-b">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-bold">
                          File Number
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold">
                          Installment No
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold">
                          Due Amount
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold">
                          Paid Amount
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold">
                          Paid At
                        </th>
                        <th className="px-4 py-2 text-left text-xs font-bold">
                          Customer
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {collectionsPage.content.map((record) => (
                        <tr key={record.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2 text-xs">
                            {record.loan?.fileNumber}
                          </td>
                          <td className="px-4 py-2 text-xs">
                            {record.installmentNumber}
                          </td>
                          <td className={`px-4 py-2 text-xs ${record.dueAmount < 0 ? "text-red-400" : "text-gray-500"}`}>
                            {Number(record.dueAmount) === 0
                              ? "No outstanding due"
                              : formatLKR(record.dueAmount)}
                          </td>
                          <td className="px-4 py-2 text-xs font-semibold text-green-600">
                            {Number(record.paidAmount) === 0
                              ? "No payment"
                              : formatLKR(record.paidAmount)}
                          </td>
                          <td className="px-4 py-2 text-xs">
                            {new Date(record.paidAt).toLocaleString()}
                          </td>
                          <td className="px-4 py-2 text-xs">
                            {record.loan?.customer?.name}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex items-center justify-between border-t px-4 py-2 text-xs text-gray-600">
                  <span>
                    Showing {startRecord}–{endRecord} of {officerTotalElements} collections
                  </span>
                  {officerTotalPages > 1 && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fetchOfficerPage(officerId, officerPage - 1)}
                      disabled={officerPage === 1 || loadingOfficerPages[officerId]}
                      className="rounded border px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Previous
                    </button>
                    {visiblePages.map((pageNumber) => (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => fetchOfficerPage(officerId, pageNumber)}
                        disabled={loadingOfficerPages[officerId]}
                        className={`rounded border px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50 ${
                          officerPage === pageNumber ? 'bg-gray-800 text-white' : ''
                        }`}
                      >
                        {pageNumber}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => fetchOfficerPage(officerId, officerPage + 1)}
                      disabled={officerPage === officerTotalPages || loadingOfficerPages[officerId]}
                      className="rounded border px-2 py-1 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Next
                    </button>
                  </div>
                  )}
                </div>
              </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default FieldOfficerPerformancePage;