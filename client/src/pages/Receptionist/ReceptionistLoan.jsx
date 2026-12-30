import React, { useEffect, useState } from 'react'
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import DatePicker from "react-datepicker";

import axiosAPI from '../../api/axiosAPI'

const ReceptionistLoan = () => {

    const [searchCustomer, setSearchCustomer] = useState('');
    const [existCustomer, setExistCustomer] = useState(null);
    const [isEmployee, setIsEmployee] = useState(false);
    const [lastFileNumber, setLastFileNumber] = useState();

    const [nic, setNic] = useState();
    const [name, setName] = useState();
    const [email, setEmail] = useState();
    const [address, setAddress] = useState();
    const [phoneNumber, setPhoneNumber] = useState();
    const [bank, setBank] = useState();
    const [bankAccount, setBankAccount] = useState();

    const [suggestions, setSuggestions] = useState([]);
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [loading, setLoading] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isCheckingCustomer, setIsCheckingCustomer] = useState(false);

    const handleCustomerChange = (e) => {
        setCustomerForm({ ...customerForm, [e.target.name]: e.target.value });
    };

    const [customerForm, setCustomerForm] = useState({
        nic: '',
        name: '',
        email: '',
        address: '',
        phoneNumber: '',
        bank: '',
        bankAccount: ''
    });

    const [loanForm, setLoanForm] = useState({
        fileNumber: '',
        loanAmount: '',
        interestRate: '',
        documentCharge: '100',
        numberOfInstallments: '',
        loanType: "",
        endAt: "",
        customerId: '',
        name: '',
        email: '',
        address: '',
        phoneNumber: '',
        bank: '',
        bankAccount: ''
    });

    const clearLoanForm = () => {
        setLoanForm({
            fileNumber: '',
            loanAmount: '',
            interestRate: '',
            documentCharge: '100',
            numberOfInstallments: '',
            loanType: "DAILY",
            endAt: "",
            name: '',
            email: '',
            address: '',
            phoneNumber: '',
            bank: '',
            bankAccount: ''
        });
        setSearchCustomer('');
        setExistCustomer(null);
        setIsEmployee(false);
    };

    const checkCustomerExists = async () => {
        if (isCheckingCustomer) return;
        if (!searchCustomer.trim()) {
            toast.error('Please enter a customer NIC');
            return;
        }
        try {
            setIsCheckingCustomer(true);
            const response = await axiosAPI.get(`/recep/customers/${searchCustomer}`);
            if (response.status === 200) {
                setExistCustomer(response.data);
                setLoanForm(prev => ({
                    ...prev,
                    customerId: response.data.nic,
                    name: '',
                    email: '',
                    address: '',
                    phoneNumber: '',
                    bank: '',
                    bankAccount: ''
                }));
                setIsEmployee(false);
                toast.success('Customer found!');
            }
        } catch (e) {
            console.log(e);
            if (e.response?.status === 404) {
                setExistCustomer(null);
                setIsEmployee(true);
                setLoanForm(prev => ({
                    ...prev,
                    customerId: searchCustomer
                }));
                toast.info('Customer not found. Please fill in customer details.');
            } else if (e.response?.status === 400) {
                setExistCustomer(null);
                setIsEmployee(false);
                toast.info('Please enter valid NIC.');
            }
            else {
                toast.error('Error checking customer. Please try again.');
            }
        } finally {
            setIsCheckingCustomer(false);
        }
    };
    const clearCustomerForm = () => {
        setCustomerForm({
            nic: '',
            name: '',
            email: '',
            address: '',
            phoneNumber: '',
            bank: '',
            bankAccount: ''
        });
    };

    const handleLoanSubmit = async (e) => {
        e.preventDefault();
        if (!loanForm.customerId) {
            toast.error('Please search and select a customer first');
            return;
        }
        if (isEmployee) {
            if (!loanForm.name || !loanForm.address || !loanForm.phoneNumber) {
                toast.error('Please fill in all customer details');
                return;
            }
        }
        try {
            setIsCreating(true);
            const response = await axiosAPI.post('/recep/loans', loanForm);
            toast.success('Loan created successfully!');
            clearLoanForm();
            setIsCreating(false);
        } catch (error) {
            if (error.response) {
                const status = error.response.status;
                const message = error.response.data?.message;
                if (status === 409 && message) {
                    toast.error(message);
                } else {
                    toast.error(message || 'Something went wrong');
                }
            } else {
                toast.error('Failed to connect to server');
            }
            setIsCreating(false);
        }
    };

    const fetchlastFileNumber = async (loanType) => {
        try {
            const res = await axiosAPI.get(`/recep/loans/lastFileNumber/${loanType}`);
            console.log("Result : ", res.data);
            setLastFileNumber(res.data);
        } catch (e) {
            console.log(e);
        }
    }

    const handleLoanChange = (e) => {
        const { name, value } = e.target;
        setLoanForm(prev => ({
            ...prev,
            [name]: value
        }));
    };

    useEffect(() => {
        const delayDebounce = setTimeout(() => {
            if (searchCustomer.trim().length >= 3) {
                fetchSuggestions();
            } else {
                setSuggestions([]);
                setShowSuggestions(false);
            }
        }, 400);
        return () => clearTimeout(delayDebounce);
    }, [searchCustomer]);

    const fetchSuggestions = async () => {
        try {
            setLoading(true);
            const res = await axiosAPI.get(`/recep/customers/search?nic=${searchCustomer}`);
            setSuggestions(res.data);
            setShowSuggestions(true);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className='p-3 sm:p-4'>
            <ToastContainer position="top-right" autoClose={3000} />
            <div className='flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
                <div>
                    <h1 className="mb-2 text-2xl font-bold text-gray-800 sm:text-3xl">
                        Create New Loan
                    </h1>
                    <p className="text-gray-600">
                        Create new loan accounts and track their progress
                    </p>
                </div>
                <div className='w-full md:w-auto'>
                    <div className='relative flex w-full flex-col gap-3 sm:flex-row sm:items-center md:min-w-[420px]'>
                        <span className='text-sm font-medium whitespace-nowrap text-gray-700'>
                            Search Customer
                        </span>

                        <input
                            type="text"
                            value={searchCustomer}
                            className='w-full border border-gray-300 rounded-lg px-4 py-2 
                       focus:outline-none focus:ring-2 focus:ring-blue-500 
                       focus:border-transparent'
                            placeholder="Enter NIC"
                            onChange={(e) => setSearchCustomer(e.target.value)}
                            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                        />

                        <button
                            onClick={async () => {
                                setShowSuggestions(false);
                                await checkCustomerExists();
                            }}
                            className='bg-blue-600 text-white px-6 py-2 rounded-lg 
                       whitespace-nowrap hover:bg-blue-700 
                       transition-colors shadow-md 
                       disabled:bg-gray-400 disabled:cursor-not-allowed'
                            disabled={!searchCustomer.trim() || isCheckingCustomer}
                            aria-busy={isCheckingCustomer}
                        >
                            {isCheckingCustomer ? "Searching..." : "Search"}
                        </button>

                        {/* Suggestions Dropdown */}
                        {showSuggestions && (
                            <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-60 overflow-y-auto rounded-lg border 
                        border-gray-200 bg-white shadow-lg sm:left-auto sm:right-0 sm:w-64">

                                {loading && (
                                    <div className="px-4 py-2 text-sm text-gray-500">
                                        Searching...
                                    </div>
                                )}

                                {!loading && suggestions.length === 0 && (
                                    <div className="px-4 py-2 text-sm text-gray-500">
                                        No customers found
                                    </div>
                                )}

                                {!loading && suggestions.map((nic, index) => (
                                    <div
                                        key={index}
                                        onClick={() => {
                                            setSearchCustomer(nic);
                                            setShowSuggestions(false);
                                        }}
                                        className="px-4 py-2 cursor-pointer hover:bg-blue-50 transition-colors"
                                    >
                                        <div className="font-medium text-gray-800">
                                            {nic}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className='mt-6 rounded-2xl p-4 shadow-2xl sm:p-6'>
                {existCustomer && existCustomer.loans?.length > 0 ? (
                    <div className="mb-6 bg-white rounded-xl shadow-lg overflow-hidden">

                        <div className="mb-6">
                            <h2 className="text-xl font-semibold text-gray-800">
                                {`${existCustomer.name}'s loan details`}
                            </h2>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full">

                                <thead>
                                    <tr className="bg-gradient-to-r from-gray-700 to-gray-800 text-white">
                                        <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            File <br /> Number
                                        </th>
                                        <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Created <br /> At
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Amount
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Interest
                                        </th>
                                        <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Installments
                                        </th>
                                        <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Installment <br /> Amount
                                        </th>
                                        <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Entered By
                                        </th>
                                        <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                                            Status
                                        </th>
                                    </tr>
                                </thead>

                                {console.log("Exist Customer : ", existCustomer)}

                                <tbody className="divide-y divide-gray-200">
                                    {existCustomer.loans.map((loan, key) => (
                                        <tr
                                            key={key}
                                            className={`${key % 2 === 0 ? 'bg-gray-50' : 'bg-white'} hover:bg-blue-50 transition-colors text-center`}
                                        >
                                            <td className="px-6 py-4 text-sm font-semibold text-gray-800 whitespace-nowrap text-center">
                                                {loan.fileNumber == "" ? "Not Assigned" : loan.fileNumber}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                {new Date(loan.createdAt).toLocaleDateString('en-GB')}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                Rs. {parseFloat(loan.amount).toLocaleString()}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                {loan.interestRate}%
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                {loan.noOfInstallments}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                Rs. {((parseFloat(loan.amount) * loan.interestRate) / 100.0).toLocaleString()}
                                            </td>

                                            <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap">
                                                {loan.enteredBy.firstName} {loan.enteredBy.lastName}
                                                <br /> NIC : {loan.enteredBy.nic}
                                            </td>

                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span
                                                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border
                                    ${loan.status === "PENDING"
                                                            ? "bg-yellow-100 text-yellow-700 border-yellow-200"
                                                            : loan.status === "REJECTED"
                                                                ? "bg-red-100 text-red-700 border-red-200"
                                                                : loan.status === "APPROVED"
                                                                    ? "bg-green-100 text-green-700 border-green-200"
                                                                    : "bg-gray-100 text-gray-600 border-gray-200"
                                                        }`}
                                                >
                                                    {loan.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    </div>
                ) : (
                    <h2 className="text-xl font-semibold text-gray-800 mb-6">
                        Loan Details
                    </h2>
                )}

                <form onSubmit={handleLoanSubmit}>
                    {loanForm.customerId ?
                        <div className='mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
                            <div className="flex items-center gap-3">
                                <span className="text-md text-gray-500">Customer ID:</span>
                                <span className="rounded-md bg-blue-600 px-3 py-1 text-md font-medium text-white">
                                    {loanForm.customerId}
                                </span>
                            </div>
                            {lastFileNumber ?
                                <div className='flex items-center gap-3'>
                                    <span className='text-md text-gray-500'>Last File Number:</span>
                                    <span className="rounded-md bg-gradient-to-r from-gray-700 to-gray-800 px-3 py-1 text-md font-medium text-white">
                                        {lastFileNumber} + 1
                                    </span>
                                </div>
                                :
                                ""}
                        </div>
                        :
                        ""
                    }
                    <div className='mt-4 grid grid-cols-1 md:grid-cols-2 gap-6 mb-6'>
                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                Loan Type <span className='text-red-500'>*</span>
                            </span>
                            <select
                                name="loanType"
                                value={loanForm.loanType}
                                className='w-full bg-white px-4 py-3 border border-gray-300 rounded-lg 
                       focus:outline-none focus:ring-2 focus:ring-blue-500 
                       focus:border-transparent transition-all'
                                onChange={(e) => {
                                    handleLoanChange(e);
                                    fetchlastFileNumber(e.target.value);
                                }}
                            >
                                <option value="">Select Loan Type</option>
                                <option value="DAILY">Daily</option>
                                <option value="WEEKLY">Weekly</option>
                            </select>
                        </div>

                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                File Number <span className='text-red-500'>*</span>
                            </span>
                            <input
                                type="text"
                                name="fileNumber"
                                value={loanForm.fileNumber}
                                onChange={handleLoanChange}
                                placeholder="Enter file number"
                                required
                                className='w-full px-4 py-3 border border-gray-300 rounded-lg 
                       focus:outline-none focus:ring-2 focus:ring-blue-500 
                       focus:border-transparent transition-all'
                            />
                        </div>

                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                Loan Amount (LKR) <span className='text-red-500'>*</span>
                            </span>
                            <input
                                type="number"
                                name="loanAmount"
                                value={loanForm.loanAmount}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === "") {
                                        setLoanForm(prev => ({ ...prev, loanAmount: "" }));
                                        return;
                                    }
                                    const regex = /^\d+(\.\d{0,2})?$/;
                                    if (regex.test(value)) {
                                        setLoanForm(prev => ({ ...prev, loanAmount: value }));
                                    }
                                }}
                                placeholder="Enter loan amount"
                                min="0"
                                step="0.01"
                                required
                                className='w-full px-4 py-3 border border-gray-300 rounded-lg 
    focus:outline-none focus:ring-2 focus:ring-blue-500 
    focus:border-transparent transition-all'
                            />
                        </div>

                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                Interest Rate (%) <span className='text-red-500'>*</span>
                            </span>
                            <input
                                type="number"
                                name="interestRate"
                                value={loanForm.interestRate}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === "") {
                                        setLoanForm(prev => ({ ...prev, interestRate: "" }));
                                        return;
                                    }
                                    const regex = /^\d+(\.\d{0,2})?$/;
                                    if (regex.test(value)) {
                                        setLoanForm(prev => ({ ...prev, interestRate: value }));
                                    }
                                }}
                                placeholder='Enter interest rate'
                                required
                                className='w-full px-4 py-3 border border-gray-300 rounded-lg 
                       focus:outline-none focus:ring-2 focus:ring-blue-500 
                       focus:border-transparent transition-all'
                            />
                        </div>

                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                Document Charges <span className='text-red-500'>*</span>
                            </span>
                            <input
                                type="number"
                                name="documentCharge"
                                value={loanForm.documentCharge}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === "") {
                                        setLoanForm(prev => ({ ...prev, documentCharge: "" }));
                                        return;
                                    }
                                    const regex = /^\d+(\.\d{0,2})?$/;
                                    if (regex.test(value)) {
                                        setLoanForm(prev => ({ ...prev, documentCharge: value }));
                                    }
                                }}
                                placeholder="100"
                                min="0"
                                step="1"
                                required
                                className='w-full px-4 py-3 border border-gray-300 rounded-lg 
                       focus:outline-none focus:ring-2 focus:ring-blue-500 
                       focus:border-transparent transition-all'
                            />
                        </div>

                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                Number of Installments <span className='text-red-500'>*</span>
                            </span>
                            <input
                                type="number"
                                name="numberOfInstallments"
                                placeholder='Enter installment value'
                                value={loanForm.numberOfInstallments}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    if (value === "") {
                                        setLoanForm(prev => ({ ...prev, numberOfInstallments: "" }));
                                        return;
                                    }
                                    const regex = /^[1-9]\d*$/;
                                    if (regex.test(value)) {
                                        setLoanForm(prev => ({
                                            ...prev,
                                            numberOfInstallments: value
                                        }));
                                    }
                                }}
                                min="1"
                                step="1"
                                required
                                className='w-full px-4 py-3 border border-gray-300 rounded-lg 
    focus:outline-none focus:ring-2 focus:ring-blue-500 
    focus:border-transparent transition-all'
                            />
                        </div>

                        <div className='flex flex-col'>
                            <span className='mb-2 text-sm font-medium text-gray-700'>
                                Loan End Date <span className='text-red-500'>*</span>
                            </span>

                            <DatePicker
                                selected={loanForm.endAt ? new Date(loanForm.endAt) : null}
                                onChange={(date) => {
                                    // Format to YYYY-MM-DD for storage
                                    const formatted = date ? date.toISOString().split('T')[0] : "";
                                    setLoanForm(prev => ({
                                        ...prev,
                                        endAt: formatted
                                    }));
                                }}
                                dateFormat="yyyy/MM/dd"
                                placeholderText="Select loan end date"
                                required
                                minDate={new Date()} // optional: prevent past dates
                                className='w-full px-4 py-3 border border-gray-300 rounded-lg 
        focus:outline-none focus:ring-2 focus:ring-blue-500 
        focus:border-transparent transition-all text-sm text-gray-700'
                            />
                        </div>
                    </div>

                    {/* New Customer Details Section */}
                    {isEmployee && (
                        <div className="mt-6 bg-white rounded-xl shadow-lg p-6">
                            <h3 className="text-xl font-semibold text-gray-800 mb-6">
                                New Customer Details
                            </h3>

                            <div className="relative grid grid-cols-1 md:grid-cols-2 gap-6">

                                <div className="flex flex-col">
                                    <span className="mb-2 text-sm font-medium text-gray-700">
                                        Customer Name <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="text"
                                        name="name"
                                        value={loanForm.name}
                                        onChange={handleLoanChange}
                                        placeholder="Enter customer name"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 
                               focus:border-transparent transition-all"
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <span className="mb-2 text-sm font-medium text-gray-700">
                                        Customer Email (Optional)
                                    </span>
                                    <input
                                        type="email"
                                        name="email"
                                        value={loanForm.email}
                                        onChange={handleLoanChange}
                                        placeholder="customer@example.com"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 
                               focus:border-transparent transition-all"
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <span className="mb-2 text-sm font-medium text-gray-700">
                                        Customer Address <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="text"
                                        name="address"
                                        value={loanForm.address}
                                        onChange={handleLoanChange}
                                        placeholder="Enter customer address"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 
                               focus:border-transparent transition-all"
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <span className="mb-2 text-sm font-medium text-gray-700">
                                        Customer Phone Number <span className="text-red-500">*</span>
                                    </span>
                                    <input
                                        type="tel"
                                        name="phoneNumber"
                                        value={loanForm.phoneNumber}
                                        onChange={handleLoanChange}
                                        placeholder="07XXXXXXXX"
                                        pattern="[0-9]{10}"
                                        required
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 
                               focus:border-transparent transition-all"
                                    />
                                </div>

                                {/* Divider */}
                                <div className="md:col-span-2 border-t border-gray-200 my-2"></div>

                                <div className="flex flex-col">
                                    <span className="mb-2 text-sm font-medium text-gray-700">
                                        Bank Account Number (Optional)
                                    </span>
                                    <input
                                        type="text"
                                        name="bankAccount"
                                        value={loanForm.bankAccount}
                                        onChange={handleLoanChange}
                                        placeholder="Enter bank account number"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 
                               focus:border-transparent transition-all"
                                    />
                                </div>

                                <div className="flex flex-col">
                                    <span className="mb-2 text-sm font-medium text-gray-700">
                                        Bank Name (Optional)
                                    </span>
                                    <input
                                        type="text"
                                        name="bank"
                                        value={loanForm.bank}
                                        onChange={handleLoanChange}
                                        placeholder="Enter bank name"
                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg 
                               focus:outline-none focus:ring-2 focus:ring-blue-500 
                               focus:border-transparent transition-all"
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    <div className='mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end'>
                        <button
                            type="button"
                            onClick={clearLoanForm}
                            disabled={isCreating}
                            className='border border-gray-400 px-6 py-2 rounded-lg hover:bg-gray-100 transition-colors'
                        >
                            Clear
                        </button>
                        <button
                            type="submit"
                            disabled={!loanForm.customerId || isCreating}
                            className={`
    inline-flex items-center justify-center gap-2
    w-full sm:w-auto
    px-6 py-2.5 rounded-lg font-semibold
    transition-all duration-200
    shadow-sm
    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
    active:scale-[0.98]
    disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none
    ${isCreating
                                    ? "bg-blue-500 text-white"
                                    : "bg-blue-600 text-white hover:bg-blue-700"
                                }
  `}
                        >
                            {isCreating && (
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                            )}
                            {isCreating ? "Creating..." : "Create Loan"}
                        </button>
                    </div>
                </form>
            </div>
        </div >
    )
}

export default ReceptionistLoan