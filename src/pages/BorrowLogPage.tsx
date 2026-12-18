import { useEffect, useState } from "react";

import {
    getMyBorrows,
    returnBorrowedBooks
} from "../api/borrowApi";

import type { BorrowHistoryItem } from "../types/borrow";

function MyBorrowingPage() {
    const [history, setHistory] = useState<BorrowHistoryItem[]>([]);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);

    const [loading, setLoading] = useState(false);
    const [returning, setReturning] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadHistory = async () => {
        setLoading(true);
        setError("");

        try {
            const response = await getMyBorrows();
            setHistory(response ?? []);
            setSelectedIds([]);
        } catch (err) {
            console.error("Failed to load borrowing history:", err);
            setError("Unable to load your borrowing history.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadHistory();
    }, []);

    const activeBorrows = history.filter(
        item => item.status === "Borrowed"
    );

    const toggleBorrowDetail = (id: number) => {
        setSelectedIds(previous =>
            previous.includes(id)
                ? previous.filter(item => item !== id)
                : [...previous, id]
        );
    };

    const handleReturn = async () => {
        if (selectedIds.length === 0) {
            setError("Please select at least one book to return.");
            return;
        }

        setReturning(true);
        setError("");
        setMessage("");

        try {
            await returnBorrowedBooks({
                borrowDetailIds: selectedIds
            });

            setMessage("Selected books returned successfully.");
            await loadHistory();
        } catch (err: any) {
            console.error("Return failed:", err);

            setError(
                err.response?.data?.message ||
                (typeof err.response?.data === "string"
                    ? err.response.data
                    : "Unable to return books.")
            );
        } finally {
            setReturning(false);
        }
    };

    const formatDate = (date: string) =>
        new Date(date).toLocaleDateString();

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-7xl">

                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-gray-800">
                        My Borrowing / Return
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        View your borrowing history and return books.
                    </p>
                </div>

                {message && (
                    <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
                        <div>
                            <h2 className="font-semibold text-gray-800">
                                My Borrowing History
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                Currently borrowed: {activeBorrows.length} books
                            </p>
                        </div>

                        <button
                            onClick={handleReturn}
                            disabled={selectedIds.length === 0 || returning}
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {returning
                                ? "Returning..."
                                : `Return Selected (${selectedIds.length})`}
                        </button>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-gray-500">
                            Loading borrowing history...
                        </div>
                    ) : history.length === 0 ? (
                        <div className="p-10 text-center text-gray-500">
                            You haven't borrowed any books yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-5 py-4">Select</th>
                                        <th className="px-5 py-4">Book</th>
                                        <th className="px-5 py-4">Borrowed</th>
                                        <th className="px-5 py-4">Due Date</th>
                                        <th className="px-5 py-4">Returned</th>
                                        <th className="px-5 py-4">Status</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {history.map(item => (
                                        <tr key={item.borrowDetailId}>
                                            <td className="px-5 py-4">
                                                {item.status === "Borrowed" && (
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedIds.includes(item.borrowDetailId)}
                                                        onChange={() =>
                                                            toggleBorrowDetail(item.borrowDetailId)
                                                        }
                                                        className="h-4 w-4"
                                                    />
                                                )}
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-800">
                                                    {item.bookTitle}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Transaction #{item.transactionId}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatDate(item.borrowedAt)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {formatDate(item.dueDate)}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {item.returnedAt
                                                    ? formatDate(item.returnedAt)
                                                    : "-"}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                    item.status === "Borrowed"
                                                        ? "bg-yellow-100 text-yellow-700"
                                                        : "bg-green-100 text-green-700"
                                                }`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default MyBorrowingPage;
