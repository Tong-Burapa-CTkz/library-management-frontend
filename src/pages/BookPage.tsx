import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import { borrowBooks } from "../api/borrowApi";

import {
    getBooks,
    searchBooks,
    createBooks,
    updateBook,
    deleteBook,
    getDeletedBooks,
    restoreBook
} from "../api/bookApi";

import type {
    Book,
    CreateBookRequest
} from "../types/book";

const emptyForm: CreateBookRequest = {
    isbn: "",
    title: "",
    author: "",
    publisher: "",
    publicationYear: new Date().getFullYear(),
    category: "",
    shelfLocation: "",
    totalCopies: 1
};

function getUserRoles(): string[] {
    try {
        const token = localStorage.getItem("token");

        if (!token) return [];

        const tokenPayload = token.split(".")[1];

        if (!tokenPayload) return [];

        // JWT uses Base64URL encoding. Convert it to Base64 and add padding.
        const base64 = tokenPayload
            .replace(/-/g, "+")
            .replace(/_/g, "/")
            .padEnd(Math.ceil(tokenPayload.length / 4) * 4, "=");

        const payload = JSON.parse(atob(base64));

        // Support both short JWT claim names ("role", "roles")
        // and ASP.NET Core ClaimTypes.Role claim names.
        const roleClaim = Object.entries(payload).find(([key]) => {
            const normalizedKey = key.toLowerCase();

            return (
                normalizedKey === "role" ||
                normalizedKey === "roles" ||
                normalizedKey.endsWith("/role") ||
                normalizedKey.endsWith("/roles")
            );
        })?.[1];

        if (!roleClaim) return [];

        const roleValues = Array.isArray(roleClaim) ? roleClaim : [roleClaim];

        return roleValues
            .filter((role): role is string => typeof role === "string")
            .map(role => role.trim())
            .filter(Boolean);
    } catch (error) {
        console.error("Unable to read roles from JWT:", error);
        return [];
    }
}

function BooksPage() {
    const [books, setBooks] = useState<Book[]>([]);
    const [pageNumber, setPageNumber] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalCount, setTotalCount] = useState(0);

    const [selectedBookIds, setSelectedBookIds] = useState<number[]>([]);
    const [borrowing, setBorrowing] = useState(false);
    const [borrowMessage, setBorrowMessage] = useState("");
    const [deletedBooks, setDeletedBooks] = useState<Book[]>([]);
    const [showDeletedBooks, setShowDeletedBooks] = useState(false);
    const [loadingDeleted, setLoadingDeleted] = useState(false);
    const [deletedError, setDeletedError] = useState("");
    const [restoringBookId, setRestoringBookId] = useState<number | null>(null);

    const [title, setTitle] = useState("");
    const [author, setAuthor] = useState("");
    const [isbn, setIsbn] = useState("");
    const [category, setCategory] = useState("");
    const [availability, setAvailability] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [showModal, setShowModal] = useState(false);
    const [editingBook, setEditingBook] = useState<Book | null>(null);
    const [form, setForm] = useState<CreateBookRequest>(emptyForm);

    const roles = getUserRoles();

    const normalizedRoles = roles.map(role => role.toLowerCase());

    const canManageBooks = normalizedRoles.some(role =>
        ["admin", "moderator"].includes(role)
    );

    const canDeleteBooks = normalizedRoles.includes("admin");

    const hasSearch = Boolean(
        title.trim() ||
        author.trim() ||
        isbn.trim() ||
        category.trim() ||
        availability !== ""
    );

    // Load books
    const loadBooks = async (page = 1) => {
        setLoading(true);
        setError("");
        setMessage("");

        try {
            const response = hasSearch
                ? await searchBooks({
                    title: title.trim() || undefined,
                    author: author.trim() || undefined,
                    isbn: isbn.trim() || undefined,
                    category: category.trim() || undefined,
                    isAvailable:
                        availability === ""
                            ? undefined
                            : availability === "true",
                    pageNumber: page,
                    pageSize: 10,
                    sortBy: "Title",
                    sortDescending: false
                })
                : await getBooks({
                    pageNumber: page,
                    pageSize: 10
                });

            setBooks(response.books ?? []);
            setPageNumber(response.pageNumber);
            setTotalPages(response.totalPages);
            setTotalCount(response.totalCount);
        } catch (err) {
            console.error("Failed to load books:", err);
            setError("Unable to load books. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Automatic search with 300ms debounce
    useEffect(() => {
        const timer = setTimeout(async () => {
            const hasTextSearch =
                title.trim().length >= 3 ||
                author.trim().length >= 3 ||
                isbn.trim().length >= 3 ||
                category.trim().length >= 3;

            const hasAvailabilityFilter = availability !== "";

            const allFieldsEmpty =
                !title.trim() &&
                !author.trim() &&
                !isbn.trim() &&
                !category.trim() &&
                availability === "";

            if (hasTextSearch || hasAvailabilityFilter || allFieldsEmpty) {
                setLoading(true);
                setError("");

                try {
                    const response =
                        hasTextSearch || hasAvailabilityFilter
                            ? await searchBooks({
                                title: title.trim() || undefined,
                                author: author.trim() || undefined,
                                isbn: isbn.trim() || undefined,
                                category: category.trim() || undefined,
                                isAvailable:
                                    availability === ""
                                        ? undefined
                                        : availability === "true",
                                pageNumber: 1,
                                pageSize: 10,
                                sortBy: "Title",
                                sortDescending: false
                            })
                            : await getBooks({
                                pageNumber: 1,
                                pageSize: 10
                            });

                    setBooks(response.books ?? []);
                    setPageNumber(response.pageNumber);
                    setTotalPages(response.totalPages);
                    setTotalCount(response.totalCount);
                } catch (err) {
                    console.error("Automatic search failed:", err);
                    setError("Unable to search books.");
                } finally {
                    setLoading(false);
                }
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [title, author, isbn, category, availability]);

    // Borrow books
    const toggleBookSelection = (book: Book) => {
        if (!book.isAvailable || book.availableCopies <= 0) {
            return;
        }

        setSelectedBookIds(previous =>
            previous.includes(book.id)
                ? previous.filter(id => id !== book.id)
                : [...previous, book.id]
        );
    };

    const handleBorrowSelected = async () => {
        if (selectedBookIds.length === 0) {
            setError("Please select at least one available book.");
            return;
        }

        setBorrowing(true);
        setError("");
        setMessage("");
        setBorrowMessage("");

        try {
            const response = await borrowBooks({
                bookIds: selectedBookIds
            });

            setBorrowMessage(
                response.message || "Books borrowed successfully."
            );

            setSelectedBookIds([]);

            await loadBooks(pageNumber);
        } catch (err: any) {
            console.error("Borrow failed:", err);

            setError(
                err.response?.data?.message ||
                (typeof err.response?.data === "string"
                    ? err.response.data
                    : "Unable to borrow books.")
            );
        } finally {
            setBorrowing(false);
        }
    };

    const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        await loadBooks(1);
    };

    const clearSearch = () => {
        setTitle("");
        setAuthor("");
        setIsbn("");
        setCategory("");
        setAvailability("");
        setSelectedBookIds([]);
    };

    // Create / Update books
    const openCreateModal = () => {
        setEditingBook(null);
        setForm({ ...emptyForm });
        setShowModal(true);
    };

    const openEditModal = (book: Book) => {
        setEditingBook(book);

        setForm({
            isbn: book.isbn,
            title: book.title,
            author: book.author,
            publisher: book.publisher,
            publicationYear: book.publicationYear,
            category: book.category,
            shelfLocation: book.shelfLocation,
            totalCopies: book.totalCopies
        });

        setShowModal(true);
    };

    const handleFormChange = (
        field: keyof CreateBookRequest,
        value: string
    ) => {
        setForm(previous => ({
            ...previous,
            [field]:
                field === "publicationYear" || field === "totalCopies"
                    ? Number(value)
                    : value
        }));
    };

    const handleSave = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError("");
        setMessage("");

        try {
            if (editingBook) {
                const response = await updateBook(editingBook.id, form);
                setMessage(response.message || "Book updated successfully.");
            } else {
                const response = await createBooks([form]);
                setMessage(response.message || "Book created successfully.");
            }

            setShowModal(false);
            await loadBooks(1);
        } catch (err: any) {
            console.error("Failed to save book:", err);

            setError(
                err.response?.data?.message ||
                err.response?.data ||
                "Unable to save book."
            );
        }
    };

    // Delete book
    const handleDelete = async (book: Book) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${book.title}"?`
        );

        if (!confirmed) return;

        setError("");
        setMessage("");

        try {
            const response = await deleteBook(book.id);

            setMessage(response.message || "Book deleted successfully.");

            setSelectedBookIds(previous =>
                previous.filter(id => id !== book.id)
            );

            await loadBooks(pageNumber);

            if (showDeletedBooks) {
                await loadDeletedBooks();
            }
        } catch (err: any) {
            console.error("Failed to delete book:", err);

            setError(
                err.response?.data?.message ||
                err.response?.data ||
                "Unable to delete book."
            );
        }
    };

    // Load deleted books
    const loadDeletedBooks = async () => {
        setLoadingDeleted(true);
        setDeletedError("");

        try {
            const response = await getDeletedBooks();
            setDeletedBooks(response ?? []);
        } catch (err: any) {
            console.error("Failed to load deleted books:", err);

            setDeletedError(
                err.response?.data?.message ||
                "Unable to load deleted books."
            );
        } finally {
            setLoadingDeleted(false);
        }
    };

    // Show / hide deleted books
    const handleToggleDeletedBooks = async () => {
        if (showDeletedBooks) {
            setShowDeletedBooks(false);
            return;
        }

        setShowDeletedBooks(true);
        await loadDeletedBooks();
    };

    // Restore book
    const handleRestore = async (book: Book) => {
        const confirmed = window.confirm(
            `Are you sure you want to restore "${book.title}"?`
        );

        if (!confirmed) return;

        setRestoringBookId(book.id);
        setError("");
        setMessage("");
        setDeletedError("");

        try {
            const response = await restoreBook(book.id);

            await loadDeletedBooks();
            await loadBooks(pageNumber);

            setMessage(
                response.message || "Book restored successfully."
            );
        } catch (err: any) {
            console.error("Failed to restore book:", err);

            setDeletedError(
                err.response?.data?.message ||
                "Unable to restore book."
            );
        } finally {
            setRestoringBookId(null);
        }
    };

    // Pagination
    const changePage = async (page: number) => {
        if (page < 1 || page > totalPages) return;

        await loadBooks(page);
    };

    const inputClass =
        "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="mx-auto max-w-7xl">

                {/* Header */}
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-800">
                            Books
                        </h1>

                        <p className="mt-1 text-sm text-gray-500">
                            Search, browse, and borrow books from the library.
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-3">
                        {canManageBooks && (
                            <>
                                <button
                                    onClick={handleToggleDeletedBooks}
                                    className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
                                >
                                    {showDeletedBooks
                                        ? "Hide Deleted Books"
                                        : "Deleted Books"}
                                </button>

                                <button
                                    onClick={openCreateModal}
                                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                                >
                                    + Add Book
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Messages */}
                {message && (
                    <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
                        {message}
                    </div>
                )}

                {borrowMessage && (
                    <div className="mb-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
                        {borrowMessage}
                    </div>
                )}

                {error && (
                    <div className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                        {typeof error === "string"
                            ? error
                            : "Something went wrong."}
                    </div>
                )}

                {/* Search */}
                <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <form onSubmit={handleSearch}>
                        <div className="mb-3 text-sm text-gray-500">
                            Search automatically after typing at least 3 characters.
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <input
                                className={inputClass}
                                placeholder="Search by title"
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                            />

                            <input
                                className={inputClass}
                                placeholder="Search by author"
                                value={author}
                                onChange={e => setAuthor(e.target.value)}
                            />

                            <input
                                className={inputClass}
                                placeholder="Search by ISBN"
                                value={isbn}
                                onChange={e => setIsbn(e.target.value)}
                            />

                            <input
                                className={inputClass}
                                placeholder="Search by category"
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                            />

                            <select
                                className={inputClass}
                                value={availability}
                                onChange={e => setAvailability(e.target.value)}
                            >
                                <option value="">All availability</option>
                                <option value="true">Available</option>
                                <option value="false">Unavailable</option>
                            </select>

                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={clearSearch}
                                    className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                    Clear
                                </button>
                            </div>
                        </div>
                    </form>
                </div>

                {/* Book Collection */}
                <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4">
                        <div>
                            <h2 className="font-semibold text-gray-800">
                                Book Collection
                            </h2>

                            <p className="mt-1 text-sm text-gray-500">
                                {totalCount} books · {selectedBookIds.length} selected
                            </p>
                        </div>

                        <button
                            onClick={handleBorrowSelected}
                            disabled={
                                selectedBookIds.length === 0 ||
                                borrowing
                            }
                            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            {borrowing
                                ? "Borrowing..."
                                : `Borrow Selected (${selectedBookIds.length})`}
                        </button>
                    </div>

                    {loading ? (
                        <div className="p-12 text-center text-gray-500">
                            Loading books...
                        </div>
                    ) : books.length === 0 ? (
                        <div className="p-12 text-center">
                            <p className="font-medium text-gray-700">
                                No books found
                            </p>

                            <p className="mt-1 text-sm text-gray-500">
                                Try changing your search criteria.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                    <tr>
                                        <th className="px-5 py-4">Select</th>
                                        <th className="px-5 py-4">Book</th>
                                        <th className="px-5 py-4">ISBN</th>
                                        <th className="px-5 py-4">Category</th>
                                        <th className="px-5 py-4">Shelf</th>
                                        <th className="px-5 py-4">Copies</th>
                                        <th className="px-5 py-4">Status</th>

                                        {canManageBooks && (
                                            <th className="px-5 py-4">Actions</th>
                                        )}
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-gray-100">
                                    {books.map(book => (
                                        <tr
                                            key={book.id}
                                            className="hover:bg-gray-50"
                                        >
                                            <td className="px-5 py-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedBookIds.includes(book.id)}
                                                    disabled={
                                                        !book.isAvailable ||
                                                        book.availableCopies <= 0 ||
                                                        borrowing
                                                    }
                                                    onChange={() =>
                                                        toggleBookSelection(book)
                                                    }
                                                    className="h-4 w-4 cursor-pointer disabled:cursor-not-allowed"
                                                />
                                            </td>

                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-gray-800">
                                                    {book.title}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    {book.author}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {book.isbn}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {book.category}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {book.shelfLocation}
                                            </td>

                                            <td className="px-5 py-4 text-gray-600">
                                                {book.availableCopies} / {book.totalCopies}
                                            </td>

                                            <td className="px-5 py-4">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                        book.isAvailable
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-red-100 text-red-700"
                                                    }`}
                                                >
                                                    {book.isAvailable
                                                        ? "Available"
                                                        : "Unavailable"}
                                                </span>
                                            </td>

                                            {canManageBooks && (
                                                <td className="px-5 py-4">
                                                    <div className="flex gap-3">
                                                        <button
                                                            onClick={() => openEditModal(book)}
                                                            className="font-medium text-blue-600 hover:text-blue-800"
                                                        >
                                                            Edit
                                                        </button>

                                                        {canDeleteBooks && (
                                                            <button
                                                                onClick={() => handleDelete(book)}
                                                                className="font-medium text-red-600 hover:text-red-800"
                                                            >
                                                                Delete
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {/* Pagination */}
                    {!loading && books.length > 0 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 px-5 py-4">
                            <p className="text-sm text-gray-500">
                                Page {pageNumber} of {totalPages}
                            </p>

                            <div className="flex gap-2">
                                <button
                                    disabled={pageNumber <= 1}
                                    onClick={() => changePage(pageNumber - 1)}
                                    className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Previous
                                </button>

                                <button
                                    disabled={pageNumber >= totalPages}
                                    onClick={() => changePage(pageNumber + 1)}
                                    className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Deleted Books Section */}
                {canManageBooks && showDeletedBooks && (
                    <div className="mt-6 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="border-b border-gray-200 px-5 py-4">
                            <h2 className="font-semibold text-gray-800">
                                Deleted Books
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                {deletedBooks.length} deleted books
                            </p>
                        </div>

                        {deletedError && (
                            <div className="m-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                                {deletedError}
                            </div>
                        )}

                        {loadingDeleted ? (
                            <div className="p-12 text-center text-gray-500">
                                Loading deleted books...
                            </div>
                        ) : deletedBooks.length === 0 ? (
                            <div className="p-12 text-center text-gray-500">
                                No deleted books found.
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                        <tr>
                                            <th className="px-5 py-4">Book</th>
                                            <th className="px-5 py-4">ISBN</th>
                                            <th className="px-5 py-4">Category</th>
                                            <th className="px-5 py-4">Shelf</th>
                                            <th className="px-5 py-4">Copies</th>
                                            <th className="px-5 py-4">Action</th>
                                        </tr>
                                    </thead>

                                    <tbody className="divide-y divide-gray-100">
                                        {deletedBooks.map(book => (
                                            <tr key={book.id} className="hover:bg-gray-50">
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold text-gray-800">
                                                        {book.title}
                                                    </p>
                                                    <p className="mt-1 text-xs text-gray-500">
                                                        {book.author}
                                                    </p>
                                                </td>
                                                <td className="px-5 py-4 text-gray-600">
                                                    {book.isbn}
                                                </td>
                                                <td className="px-5 py-4 text-gray-600">
                                                    {book.category}
                                                </td>
                                                <td className="px-5 py-4 text-gray-600">
                                                    {book.shelfLocation}
                                                </td>
                                                <td className="px-5 py-4 text-gray-600">
                                                    {book.availableCopies} / {book.totalCopies}
                                                </td>
                                                <td className="px-5 py-4">
                                                    <button
                                                        onClick={() => handleRestore(book)}
                                                        disabled={restoringBookId === book.id}
                                                        className="font-medium text-green-600 hover:text-green-800 disabled:cursor-not-allowed disabled:opacity-50"
                                                    >
                                                        {restoringBookId === book.id
                                                            ? "Restoring..."
                                                            : "Restore"}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Add / Edit Modal */}
            {showModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <div className="my-8 w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl">
                        <div className="mb-5 flex items-center justify-between">
                            <h2 className="text-xl font-bold text-gray-800">
                                {editingBook ? "Edit Book" : "Add New Book"}
                            </h2>

                            <button
                                onClick={() => setShowModal(false)}
                                className="text-2xl text-gray-400 hover:text-gray-700"
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSave}>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                {([
                                    ["isbn", "ISBN"],
                                    ["title", "Title"],
                                    ["author", "Author"],
                                    ["publisher", "Publisher"],
                                    ["publicationYear", "Publication Year"],
                                    ["category", "Category"],
                                    ["shelfLocation", "Shelf Location"],
                                    ["totalCopies", "Total Copies"]
                                ] as const).map(([field, label]) => (
                                    <div key={field}>
                                        <label className="mb-1 block text-sm font-medium text-gray-700">
                                            {label}
                                        </label>

                                        <input
                                            required
                                            type={
                                                field === "publicationYear" ||
                                                field === "totalCopies"
                                                    ? "number"
                                                    : "text"
                                            }
                                            min={
                                                field === "publicationYear"
                                                    ? 1
                                                    : field === "totalCopies"
                                                        ? 1
                                                        : undefined
                                            }
                                            max={
                                                field === "publicationYear"
                                                    ? 2100
                                                    : field === "totalCopies"
                                                        ? 10000
                                                        : undefined
                                            }
                                            maxLength={
                                                field === "isbn" ? 20 :
                                                field === "title" ? 200 :
                                                field === "author" || field === "publisher" ? 150 :
                                                field === "category" || field === "shelfLocation" ? 100 :
                                                undefined
                                            }
                                            className={inputClass}
                                            value={form[field]}
                                            onChange={e =>
                                                handleFormChange(field, e.target.value)
                                            }
                                        />
                                    </div>
                                ))}
                            </div>

                            <div className="mt-6 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="rounded-lg border border-gray-300 px-5 py-2 text-sm text-gray-700 hover:bg-gray-100"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                                >
                                    {editingBook ? "Save Changes" : "Create Book"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

export default BooksPage;
