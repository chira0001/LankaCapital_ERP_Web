import React, { useState, useEffect, useMemo } from "react";
import { toast } from "sonner";
import axiosAPI from "@/api/axiosAPI";
import { ToastContainer } from "react-toastify";
import {
  Database,
  Download,
  Building2,
  LoaderCircle,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Tags,
  Trash2,
  UserRoundX,
} from "lucide-react";
import ActionConfirmationDialog from "@/component/ui/ActionConfirmationDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/component/ui/dialog";

const roles = ["ADMIN", "RECEPTIONIST", "FO"];
const emptyAsset = {
  assetName: "",
  purchasedMonth: "",
  depreciationMonth: "",
  rate: "",
  amount: "",
};
const isValidAsset = (asset) =>
  Boolean(
    asset.assetName.trim() &&
      asset.purchasedMonth &&
      asset.depreciationMonth &&
      asset.rate !== "" &&
      Number.isFinite(Number(asset.rate)) &&
      Number(asset.rate) >= 0 &&
      asset.amount !== "" &&
      Number.isFinite(Number(asset.amount)) &&
      Number(asset.amount) >= 0
  );

const LoadingTableSkeleton = () => (
  <div className="p-4 sm:p-6">
    <div className="flex items-center gap-3">
      <div className="h-10 w-10 rounded-full border-4 border-gray-200 border-t-black animate-spin" />
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-900">
          Loading Salary Configuration
        </p>
        <p className="text-xs text-gray-500">
          Please wait while we fetch the latest data...
        </p>
      </div>
    </div>

    <div className="mt-6 space-y-3">
      <div className="h-4 w-2/3 bg-gray-100 rounded animate-pulse" />
      <div className="h-4 w-full bg-gray-100 rounded animate-pulse" />
      <div className="h-4 w-5/6 bg-gray-100 rounded animate-pulse" />
    </div>

    <div className="mt-6 space-y-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="h-10 w-full rounded bg-gray-50 border border-gray-100 animate-pulse"
        />
      ))}
    </div>
  </div>
);

const SystemConfigurationPage = () => {
  const [loading, setLoading] = useState(true);
  const [salaryCondition, setSalaryCondition] = useState([]);
  const [isEdit, setIsEdit] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [deletedEmployees, setDeletedEmployees] = useState([]);
  const [deletedEmployeesLoading, setDeletedEmployeesLoading] = useState(true);
  const [restoringEmployeeId, setRestoringEmployeeId] = useState(null);
  const [employeeToRestore, setEmployeeToRestore] = useState(null);
  const [activeFunction, setActiveFunction] = useState(null);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [expenseCategoriesLoading, setExpenseCategoriesLoading] = useState(false);
  const [expenseCategoriesError, setExpenseCategoriesError] = useState(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [deletingCategoryId, setDeletingCategoryId] = useState(null);
  const [assets, setAssets] = useState([]);
  const [assetsLoading, setAssetsLoading] = useState(false);
  const [assetsError, setAssetsError] = useState(null);
  const [newAsset, setNewAsset] = useState(emptyAsset);
  const [editingAssetId, setEditingAssetId] = useState(null);
  const [editingAsset, setEditingAsset] = useState(emptyAsset);
  const [assetSaving, setAssetSaving] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState(null);
  const [deletingAssetId, setDeletingAssetId] = useState(null);

  const fetchAssets = async () => {
    setAssetsLoading(true);
    setAssetsError(null);
    try {
      const response = await axiosAPI.get("/admin/assets");
      if (!Array.isArray(response.data)) {
        throw new Error("Unexpected asset list response");
      }
      setAssets(response.data);
    } catch (error) {
      console.error("Failed to fetch assets:", error);
      setAssetsError("Unable to load assets. Please close and reopen this window to retry.");
      toast.error("Failed to load assets");
    } finally {
      setAssetsLoading(false);
    }
  };

  const openAssets = () => {
    setActiveFunction("assets");
    fetchAssets();
  };

  const handleAddAsset = async (event) => {
    event.preventDefault();
    if (!isValidAsset(newAsset)) {
      toast.error("Enter a name, dates, and valid non-negative asset values");
      return;
    }

    try {
      setAssetSaving(true);
      await axiosAPI.post("/admin/assets", {
        ...newAsset,
        amount: newAsset.amount,
      });
      setNewAsset(emptyAsset);
      toast.success("Asset added successfully");
      await fetchAssets();
    } catch (error) {
      console.error("Failed to add asset:", error);
      toast.error(error.response?.data?.message || "Failed to add asset");
    } finally {
      setAssetSaving(false);
    }
  };

  const handleSaveAsset = async (event) => {
    event.preventDefault();
    if (editingAssetId === null) return;
    if (!isValidAsset(editingAsset)) {
      toast.error("Enter a name, dates, and valid non-negative asset values");
      return;
    }

    try {
      setAssetSaving(true);
      const response = await axiosAPI.put(
        `/admin/assets/${editingAssetId}`,
        editingAsset
      );
      setAssets((currentAssets) =>
        currentAssets.map((asset) =>
          asset.id === editingAssetId ? response.data : asset
        )
      );
      setEditingAssetId(null);
      setEditingAsset(emptyAsset);
      toast.success("Asset updated successfully");
    } catch (error) {
      console.error("Failed to update asset:", error);
      toast.error(error.response?.data?.message || "Failed to update asset");
    } finally {
      setAssetSaving(false);
    }
  };

  const handleDeleteAsset = async () => {
    if (!assetToDelete) return;

    try {
      setDeletingAssetId(assetToDelete.id);
      await axiosAPI.delete(`/admin/assets/${assetToDelete.id}`);
      setAssets((currentAssets) =>
        currentAssets.filter((asset) => asset.id !== assetToDelete.id)
      );
      if (editingAssetId === assetToDelete.id) {
        setEditingAssetId(null);
        setEditingAsset(emptyAsset);
      }
      setAssetToDelete(null);
      toast.success("Asset deleted successfully");
    } catch (error) {
      console.error("Failed to delete asset:", error);
      toast.error(error.response?.data?.message || "Failed to delete asset");
    } finally {
      setDeletingAssetId(null);
    }
  };

  const fetchExpenseCategories = async () => {
    setExpenseCategoriesLoading(true);
    setExpenseCategoriesError(null);
    try {
      const response = await axiosAPI.get("/admin/administrative-expense-categories");
      setExpenseCategories(response.data);
    } catch (error) {
      console.error("Failed to fetch administrative expense categories:", error);
      setExpenseCategoriesError("Unable to load categories. Please close and reopen this window to retry.");
      toast.error("Failed to load expense categories");
    } finally {
      setExpenseCategoriesLoading(false);
    }
  };

  const openExpenseCategories = () => {
    setActiveFunction("categories");
    fetchExpenseCategories();
  };

  const handleSave = async () => {
    try {
      setSaveLoading(true);
      const res = await axiosAPI.put("admin/salary-meta-data", salaryCondition);
      setSalaryCondition(res.data);
      setIsEdit(false);
      toast.success("Salary Information updated successfully");
    } catch {
      toast.error("Failed to update configuration");
    } finally {
      setSaveLoading(false);
    }
  };

  const handleDatabaseExport = async () => {
    try {
      setBackupLoading(true);
      const response = await axiosAPI.get("/admin/database/export", {
        responseType: "blob",
      });
      const downloadUrl = URL.createObjectURL(response.data);
      const downloadLink = document.createElement("a");
      downloadLink.href = downloadUrl;
      downloadLink.download = `LankaCapital-Database-Backup-${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();
      window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
      toast.success("Database backup downloaded");
    } catch (error) {
      console.error("Database backup export failed:", error);
      if (error.response?.status === 403) {
        toast.error("Your account needs System Configuration access to export database backups.");
      } else {
        toast.error("Database backup export failed");
      }
    } finally {
      setBackupLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    axiosAPI
      .get("admin/salary-meta-data")
      .then((response) => {
        if (active) setSalaryCondition(response.data);
      })
      .catch((error) => {
        console.error("Failed to fetch configs:", error);
        toast.error("Failed to load configuration");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    axiosAPI
      .get("/admin/employees/deleted")
      .then((response) => {
        if (active) setDeletedEmployees(response.data);
      })
      .catch((error) => {
        console.error("Failed to fetch deleted employees:", error);
        toast.error("Failed to load deleted employees");
      })
      .finally(() => {
        if (active) setDeletedEmployeesLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleRestoreEmployee = async () => {
    if (!employeeToRestore) return;

    const employeeId = employeeToRestore.id;
    try {
      setRestoringEmployeeId(employeeId);
      await axiosAPI.put(`/admin/employees/${employeeId}/restore`);
      setDeletedEmployees((employees) =>
        employees.filter((employee) => employee.id !== employeeId)
      );
      setEmployeeToRestore(null);
      toast.success("Employee restored successfully");
    } catch (error) {
      console.error("Failed to restore employee:", error);
      toast.error("Failed to restore employee");
    } finally {
      setRestoringEmployeeId(null);
    }
  };

  const handleAddCategory = async (event) => {
    event.preventDefault();
    const categoryName = newCategoryName.trim();
    if (!categoryName) {
      toast.error("Enter a category name");
      return;
    }

    try {
      setCategorySaving(true);
      await axiosAPI.post("/admin/administrative-expense-categories", null, {
        params: { newCategory: categoryName },
      });
      await fetchExpenseCategories();
      setNewCategoryName("");
      toast.success("Expense category added");
    } catch (error) {
      console.error("Failed to add expense category:", error);
      toast.error(
        error.response?.data?.message || "Failed to add expense category"
      );
    } finally {
      setCategorySaving(false);
    }
  };

  const handleDeleteCategory = async () => {
    if (!categoryToDelete) return;

    try {
      setDeletingCategoryId(categoryToDelete.id);
      await axiosAPI.delete(
        `/admin/administrative-expense-categories/${categoryToDelete.id}`
      );
      setExpenseCategories((categories) =>
        categories.filter((category) => category.id !== categoryToDelete.id)
      );
      setCategoryToDelete(null);
      toast.success("Expense category deleted");
    } catch (error) {
      console.error("Failed to delete expense category:", error);
      toast.error(
        error.response?.data?.message || "Failed to delete expense category"
      );
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const groupedData = useMemo(() => {
    return salaryCondition.reduce((acc, item) => {
      const condition = item.salaryCondition.conditionName;
      const role = item.role.roleName;

      if (!acc[condition]) acc[condition] = {};
      acc[condition][role] = item.value;

      return acc;
    }, {});
  }, [salaryCondition]);

  const formatCondition = (text) => {
    return text
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
      .replace(/\bOt\b/g, "OT")
      .trim();
  };

  const updateValue = (condition, role, value) => {
    const updated = [...salaryCondition];
    const index = updated.findIndex(
      (item) =>
        item.salaryCondition.conditionName === condition &&
        item.role.roleName === role
    );

    if (index !== -1) {
      updated[index].value = parseFloat(value);
      setSalaryCondition(updated);
    }
  };

  return (
    <>
      <ToastContainer position="top-right" autoClose={3000} />

      <div className="min-h-screen bg-gray-50 p-3 sm:p-4 lg:p-8">
        <div className="mx-auto max-w-[1400px]">
          {/* Page Header (always visible) */}
          <div className="mb-4 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500 sm:text-xs">
                Settings
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
                System Configuration
              </h1>
              <p className="mt-1 text-xs text-gray-500 sm:mt-2 sm:text-sm">
                Open a configuration tool to manage salary settings, categories, employee recovery, and backups.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
            <button
              type="button"
              onClick={() => setActiveFunction("salary")}
              className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="mb-4 inline-flex rounded-xl bg-blue-50 p-3 text-blue-700">
                <Settings2 aria-hidden="true" size={22} />
              </span>
              <span className="block text-base font-semibold text-gray-900">Salary Configuration</span>
              <span className="mt-1 block text-sm text-gray-500">Update salary values by role.</span>
            </button>

            <button
              type="button"
              onClick={openExpenseCategories}
              className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="mb-4 inline-flex rounded-xl bg-emerald-50 p-3 text-emerald-700">
                <Tags aria-hidden="true" size={22} />
              </span>
              <span className="block text-base font-semibold text-gray-900">Expense Categories</span>
              <span className="mt-1 block text-sm text-gray-500">Add or remove administrative expense categories.</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFunction("employees")}
              className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="mb-4 inline-flex rounded-xl bg-amber-50 p-3 text-amber-700">
                <UserRoundX aria-hidden="true" size={22} />
              </span>
              <span className="block text-base font-semibold text-gray-900">Deleted Employees</span>
              <span className="mt-1 block text-sm text-gray-500">Review and restore deleted employee accounts.</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveFunction("backup")}
              className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="mb-4 inline-flex rounded-xl bg-violet-50 p-3 text-violet-700">
                <Database aria-hidden="true" size={22} />
              </span>
              <span className="block text-base font-semibold text-gray-900">Database Backup</span>
              <span className="mt-1 block text-sm text-gray-500">Export database records to an Excel workbook.</span>
            </button>

            <button
              type="button"
              onClick={openAssets}
              className="group rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <span className="mb-4 inline-flex rounded-xl bg-cyan-50 p-3 text-cyan-700">
                <Building2 aria-hidden="true" size={22} />
              </span>
              <span className="block text-base font-semibold text-gray-900">Asset Registry</span>
              <span className="mt-1 block text-sm text-gray-500">Add, edit, or delete assets.</span>
            </button>
          </div>

          <Dialog
            open={activeFunction === "salary"}
            onOpenChange={(open) => {
              if (!open) setActiveFunction(null);
            }}
          >
            <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Salary Configuration</DialogTitle>
                <DialogDescription>Update salary values for each role.</DialogDescription>
              </DialogHeader>
          {/* Content Card */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            {/* Section header */}
            <div className="flex flex-col gap-2 border-b border-gray-200 bg-gray-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-900 sm:text-base">
                  Salary Information
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  Update condition values for each role.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {isEdit ? (
                  <>
                    <button
                      disabled={saveLoading}
                      onClick={() => setIsEdit(false)}
                      className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saveLoading}
                      className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {saveLoading ? "Saving..." : "Save Changes"}
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setIsEdit(true)}
                    className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800"
                  >
                    Edit
                  </button>
                )}
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
                    isEdit
                      ? "border-amber-200 bg-amber-50 text-amber-800"
                      : "border-gray-200 bg-white text-gray-600"
                  }`}
                >
                  {isEdit ? "Edit mode" : "View mode"}
                </span>
              </div>
            </div>

            {/* Table/Card content (loading only hides this section) */}
            {loading ? (
              <LoadingTableSkeleton />
            ) : (
              <div className="p-4 sm:p-6">
                {/* ========== Mobile View (Cards) ========== */}
                <div className="md:hidden space-y-3">
                  {Object.keys(groupedData).map((condition) => (
                    <div
                      key={condition}
                      className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                    >
                      <div className="mb-3">
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCondition(condition)}
                        </p>
                        <p className="text-[11px] text-gray-500">
                          Salary condition values per role
                        </p>
                      </div>

                      <div className="space-y-2">
                        {roles.map((role) => (
                          <div
                            key={role}
                            className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2"
                          >
                            <span className="text-xs font-semibold text-gray-700">
                              {role}
                            </span>

                            <input
                              type="number"
                              disabled={!isEdit}
                              value={groupedData[condition][role] || ""}
                              className={`w-28 rounded-lg border border-gray-200 bg-white px-2 py-1 text-right text-sm outline-none transition
                                ${
                                  isEdit
                                    ? "text-gray-900 focus:ring-2 focus:ring-gray-200"
                                    : "text-gray-400"
                                }`}
                              onChange={(e) =>
                                updateValue(condition, role, e.target.value)
                              }
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* ========== Desktop/Tablet View (Table) ========== */}
                <div className="hidden md:block">
                  <div className="overflow-x-auto rounded-xl border border-gray-200">
                    <table className="min-w-[720px] w-full border-collapse">
                      <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                        <tr>
                          <th className="border border-gray-200 px-4 py-3 text-left">
                            Salary Condition
                          </th>
                          {roles.map((role) => (
                            <th
                              key={role}
                              className="border border-gray-200 px-4 py-3 text-center"
                            >
                              {role}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody className="text-sm">
                        {Object.keys(groupedData).map((condition) => (
                          <tr key={condition} className="hover:bg-gray-50">
                            <td className="border border-gray-200 px-4 py-3 font-semibold text-gray-900">
                              {formatCondition(condition)}
                            </td>

                            {roles.map((role) => (
                              <td
                                key={role}
                                className="border border-gray-200 px-4 py-3 text-center"
                              >
                                <input
                                  type="number"
                                  disabled={!isEdit}
                                  value={groupedData[condition][role] || ""}
                                  className={`w-28 rounded-lg border border-gray-200 bg-white px-2 py-1 text-center text-sm outline-none transition
                                    ${
                                      isEdit
                                        ? "text-gray-900 focus:ring-2 focus:ring-gray-200"
                                        : "text-gray-400"
                                    }`}
                                  onChange={(e) =>
                                    updateValue(condition, role, e.target.value)
                                  }
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Empty state */}
                {Object.keys(groupedData).length === 0 && (
                  <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
                    <p className="text-sm font-semibold text-gray-900">
                      No salary configuration found
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      There is no configuration data available to display.
                    </p>
                  </div>
                )}

                {/* Note */}
                <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <p className="text-xs text-gray-600">
                    Tip: Values are stored per role and salary condition. Use{" "}
                    <span className="font-semibold text-gray-800">Edit</span> to
                    change values and{" "}
                    <span className="font-semibold text-gray-800">Save Changes</span>{" "}
                    to persist.
                  </p>
                </div>
              </div>
            )}
          </div>
            </DialogContent>
          </Dialog>

          <Dialog
            open={activeFunction === "employees"}
            onOpenChange={(open) => {
              if (!open) setActiveFunction(null);
            }}
          >
            <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Deleted Employees</DialogTitle>
                <DialogDescription>Review deleted employee accounts and restore them when needed.</DialogDescription>
              </DialogHeader>
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-200 bg-gray-50 px-4 py-4 sm:px-6">
              <h2 className="text-sm font-semibold text-gray-900 sm:text-base">
                Deleted Employees
              </h2>
              <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                Review deleted employee accounts and restore them when needed.
              </p>
            </div>

            {deletedEmployeesLoading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-sm text-gray-500">
                <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
                Loading deleted employees...
              </div>
            ) : deletedEmployees.length === 0 ? (
              <div className="p-10 text-center">
                <p className="text-sm font-semibold text-gray-900">
                  No deleted employees
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Deleted employee accounts will appear here.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-[760px] w-full border-collapse text-left text-sm">
                  <thead className="bg-white text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="border-b border-gray-200 px-4 py-3 sm:px-6">Employee</th>
                      <th className="border-b border-gray-200 px-4 py-3">NIC</th>
                      <th className="border-b border-gray-200 px-4 py-3">Email</th>
                      <th className="border-b border-gray-200 px-4 py-3">Role</th>
                      <th className="border-b border-gray-200 px-4 py-3">Phone</th>
                      <th className="border-b border-gray-200 px-4 py-3 text-right sm:px-6">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deletedEmployees.map((employee) => (
                      <tr key={employee.id} className="hover:bg-gray-50">
                        <td className="border-b border-gray-100 px-4 py-3 font-medium text-gray-900 sm:px-6">
                          {employee.firstName} {employee.lastName}
                        </td>
                        <td className="border-b border-gray-100 px-4 py-3 text-gray-600">
                          {employee.nic || "—"}
                        </td>
                        <td className="border-b border-gray-100 px-4 py-3 text-gray-600">
                          {employee.email}
                        </td>
                        <td className="border-b border-gray-100 px-4 py-3 text-gray-600">
                          {employee.role || "—"}
                        </td>
                        <td className="border-b border-gray-100 px-4 py-3 text-gray-600">
                          {employee.phoneNumber || "—"}
                        </td>
                        <td className="border-b border-gray-100 px-4 py-3 text-right sm:px-6">
                          <button
                            type="button"
                            onClick={() => setEmployeeToRestore(employee)}
                            disabled={restoringEmployeeId !== null}
                            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {restoringEmployeeId === employee.id ? (
                              <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
                            ) : (
                              <RotateCcw aria-hidden="true" size={14} />
                            )}
                            {restoringEmployeeId === employee.id ? "Restoring..." : "Restore"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
            </DialogContent>
          </Dialog>

          <Dialog
            open={activeFunction === "backup"}
            onOpenChange={(open) => {
              if (!open) setActiveFunction(null);
            }}
          >
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Database Backup</DialogTitle>
                <DialogDescription>Export every database table to a separate worksheet.</DialogDescription>
              </DialogHeader>
          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div className="flex items-start gap-3">
                <span className="rounded-lg border border-gray-200 bg-gray-50 p-2 text-gray-700">
                  <Database aria-hidden="true" size={20} />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 sm:text-base">
                    Database Backup
                  </h2>
                  <p className="mt-1 text-xs text-gray-500 sm:text-sm">
                    Export every database table to a separate worksheet in an Excel file.
                  </p>
                  <p className="mt-2 text-xs text-amber-700">
                    The backup contains all database records. Store it securely.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDatabaseExport}
                disabled={backupLoading}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {backupLoading ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                ) : (
                  <Download aria-hidden="true" size={16} />
                )}
                {backupLoading ? "Exporting..." : "Export Database"}
              </button>
            </div>
          </section>
            </DialogContent>
          </Dialog>

          <Dialog
            open={activeFunction === "categories"}
            onOpenChange={(open) => {
              if (!open) setActiveFunction(null);
            }}
          >
            <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Administrative Expense Categories</DialogTitle>
                <DialogDescription>
                  Add categories or remove unused ones. Categories linked to existing expenses cannot be deleted.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleAddCategory} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(event) => setNewCategoryName(event.target.value)}
                  maxLength={100}
                  placeholder="New category name"
                  aria-label="New category name"
                  className="min-w-0 flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="submit"
                  disabled={categorySaving || !newCategoryName.trim()}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {categorySaving ? "Adding..." : "Add Category"}
                </button>
              </form>

              <div className="overflow-hidden rounded-xl border border-gray-200">
                {expenseCategoriesLoading ? (
                  <div className="flex items-center justify-center gap-2 p-8 text-sm text-gray-500">
                    <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
                    Loading categories...
                  </div>
                ) : expenseCategoriesError ? (
                  <p role="alert" className="p-6 text-sm text-red-700">
                    {expenseCategoriesError}
                  </p>
                ) : expenseCategories.length === 0 ? (
                  <p className="p-8 text-center text-sm text-gray-500">
                    No administrative expense categories found.
                  </p>
                ) : (
                  <ul className="divide-y divide-gray-100">
                    {expenseCategories.map((category) => (
                      <li
                        key={category.id}
                        className="flex items-center justify-between gap-3 px-4 py-3"
                      >
                        <span className="min-w-0 break-words text-sm font-medium text-gray-800">
                          {category.categoryName}
                        </span>
                        <button
                          type="button"
                          onClick={() => setCategoryToDelete(category)}
                          disabled={deletingCategoryId !== null}
                          aria-label={`Delete ${category.categoryName}`}
                          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <Trash2 aria-hidden="true" size={14} />
                          Delete
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog
            open={activeFunction === "assets"}
            onOpenChange={(open) => {
              if (!open) {
                setActiveFunction(null);
                setEditingAssetId(null);
              }
            }}
          >
            <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Asset Registry</DialogTitle>
                <DialogDescription>
                  Add assets or edit the details of an existing asset.
                </DialogDescription>
              </DialogHeader>

              <form
                onSubmit={handleAddAsset}
                className="grid gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <input
                  type="text"
                  required
                  maxLength={255}
                  placeholder="Asset name"
                  aria-label="Asset name"
                  value={newAsset.assetName}
                  onChange={(event) =>
                    setNewAsset((asset) => ({ ...asset, assetName: event.target.value }))
                  }
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <input
                  type="date"
                  required
                  aria-label="Purchased date"
                  value={newAsset.purchasedMonth}
                  onChange={(event) =>
                    setNewAsset((asset) => ({ ...asset, purchasedMonth: event.target.value }))
                  }
                  className="date-input rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <input
                  type="date"
                  required
                  aria-label="Depreciation date"
                  value={newAsset.depreciationMonth}
                  onChange={(event) =>
                    setNewAsset((asset) => ({ ...asset, depreciationMonth: event.target.value }))
                  }
                  className="date-input rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <input
                  type="number"
                  required
                  min="0"
                  step="any"
                  placeholder="Rate (%)"
                  aria-label="Rate percentage"
                  value={newAsset.rate}
                  onChange={(event) =>
                    setNewAsset((asset) => ({ ...asset, rate: event.target.value }))
                  }
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.01"
                    placeholder="Amount (LKR)"
                    aria-label="Amount in LKR"
                    value={newAsset.amount}
                    onChange={(event) =>
                      setNewAsset((asset) => ({ ...asset, amount: event.target.value }))
                    }
                    className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                  />
                  <button
                    type="submit"
                    disabled={assetSaving}
                    aria-label="Add asset"
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {assetSaving ? (
                      <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                    ) : (
                      <Plus aria-hidden="true" size={16} />
                    )}
                    Add
                  </button>
                </div>
              </form>

              <div className="overflow-x-auto rounded-xl border border-gray-200">
                {assetsLoading ? (
                  <div className="flex items-center justify-center gap-2 p-8 text-sm text-gray-500">
                    <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
                    Loading assets...
                  </div>
                ) : assetsError ? (
                  <p role="alert" className="p-6 text-sm text-red-700">{assetsError}</p>
                ) : assets.length === 0 ? (
                  <p className="p-8 text-center text-sm text-gray-500">
                    No assets are available.
                  </p>
                ) : (
                  <table className="min-w-[900px] w-full text-left text-sm">
                    <thead className="bg-gray-50 text-xs font-semibold text-gray-600">
                      <tr>
                        <th className="px-3 py-3">Asset</th>
                        <th className="px-3 py-3">Purchased</th>
                        <th className="px-3 py-3">Depreciated</th>
                        <th className="px-3 py-3">Rate (%)</th>
                        <th className="px-3 py-3">Amount (LKR)</th>
                        <th className="px-3 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {assets.map((asset) => {
                        const isEditing = editingAssetId === asset.id;
                        const cellInputClass =
                          "w-full min-w-24 rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

                        return (
                          <tr key={asset.id}>
                            <td className="px-3 py-2">
                              {isEditing ? (
                                <input
                                  type="text"
                                  required
                                  value={editingAsset.assetName}
                                  onChange={(event) =>
                                    setEditingAsset((value) => ({
                                      ...value,
                                      assetName: event.target.value,
                                    }))
                                  }
                                  className={cellInputClass}
                                  aria-label="Asset name"
                                />
                              ) : (
                                asset.assetName || "—"
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {isEditing ? (
                                <input
                                  type="date"
                                  required
                                  value={editingAsset.purchasedMonth}
                                  onChange={(event) =>
                                    setEditingAsset((value) => ({
                                      ...value,
                                      purchasedMonth: event.target.value,
                                    }))
                                  }
                                  className={cellInputClass}
                                  aria-label="Purchased date"
                                />
                              ) : (
                                asset.purchasedMonth || "—"
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {isEditing ? (
                                <input
                                  type="date"
                                  required
                                  value={editingAsset.depreciationMonth}
                                  onChange={(event) =>
                                    setEditingAsset((value) => ({
                                      ...value,
                                      depreciationMonth: event.target.value,
                                    }))
                                  }
                                  className={cellInputClass}
                                  aria-label="Depreciation date"
                                />
                              ) : (
                                asset.depreciationMonth || "—"
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {isEditing ? (
                                <input
                                  type="number"
                                  required
                                  min="0"
                                  step="any"
                                  value={editingAsset.rate}
                                  onChange={(event) =>
                                    setEditingAsset((value) => ({
                                      ...value,
                                      rate: event.target.value,
                                    }))
                                  }
                                  className={cellInputClass}
                                  aria-label="Rate percentage"
                                />
                              ) : (
                                asset.rate ?? "—"
                              )}
                            </td>
                            <td className="px-3 py-2">
                              {isEditing ? (
                                <input
                                  type="number"
                                  required
                                  min="0"
                                  step="0.01"
                                  value={editingAsset.amount}
                                  onChange={(event) =>
                                    setEditingAsset((value) => ({
                                      ...value,
                                      amount: event.target.value,
                                    }))
                                  }
                                  className={cellInputClass}
                                  aria-label="Amount in LKR"
                                />
                              ) : (
                                asset.amount ?? "—"
                              )}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2 text-right">
                              {isEditing ? (
                                <div className="inline-flex gap-2">
                                  <button
                                    type="button"
                                    onClick={handleSaveAsset}
                                    disabled={assetSaving}
                                    className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                                  >
                                    {assetSaving ? (
                                      <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
                                    ) : (
                                      <Save aria-hidden="true" size={14} />
                                    )}
                                    Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAssetId(null);
                                      setEditingAsset(emptyAsset);
                                    }}
                                    disabled={assetSaving}
                                    className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAssetId(asset.id);
                                      setEditingAsset({
                                        assetName: asset.assetName ?? "",
                                        purchasedMonth: asset.purchasedMonth ?? "",
                                        depreciationMonth: asset.depreciationMonth ?? "",
                                        rate: asset.rate == null ? "" : String(asset.rate),
                                        amount: asset.amount == null ? "" : String(asset.amount),
                                      });
                                    }}
                                    disabled={assetSaving || deletingAssetId !== null}
                                    className="inline-flex items-center gap-1 rounded-md border border-gray-300 px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                                  >
                                    <Pencil aria-hidden="true" size={14} />
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setAssetToDelete(asset)}
                                    disabled={assetSaving || deletingAssetId !== null}
                                    className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                                  >
                                    <Trash2 aria-hidden="true" size={14} />
                                    Delete
                                  </button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </DialogContent>
          </Dialog>

        </div>

        <ActionConfirmationDialog
          open={employeeToRestore !== null}
          onOpenChange={(open) => {
            if (!open) setEmployeeToRestore(null);
          }}
          title="Confirm Employee Restore"
          description={`Restore ${[employeeToRestore?.firstName, employeeToRestore?.lastName].filter(Boolean).join(" ") || "this employee"}? This will re-enable the employee's account.`}
          confirmLabel="Restore"
          pendingLabel="Restoring..."
          pending={restoringEmployeeId !== null}
          variant="default"
          onConfirm={handleRestoreEmployee}
        />
        <ActionConfirmationDialog
          open={categoryToDelete !== null}
          onOpenChange={(open) => {
            if (!open) setCategoryToDelete(null);
          }}
          title="Delete Expense Category"
          description={`Delete "${categoryToDelete?.categoryName ?? "this category"}"? Categories used by existing expenses cannot be deleted.`}
          confirmLabel="Delete Category"
          pendingLabel="Deleting..."
          pending={deletingCategoryId !== null}
          onConfirm={handleDeleteCategory}
        />
        <ActionConfirmationDialog
          open={assetToDelete !== null}
          onOpenChange={(open) => {
            if (!open) setAssetToDelete(null);
          }}
          title="Delete Asset"
          description={`Delete "${assetToDelete?.assetName ?? "this asset"}"? Assets referenced by financial note records cannot be deleted.`}
          confirmLabel="Delete Asset"
          pendingLabel="Deleting..."
          pending={deletingAssetId !== null}
          onConfirm={handleDeleteAsset}
        />
      </div>
    </>
  );
};

export default SystemConfigurationPage;