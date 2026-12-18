export interface Book {
    id: number;
    isbn: string;
    title: string;
    author: string;
    publisher: string;
    publicationYear: number;
    category: string;
    shelfLocation: string;
    totalCopies: number;
    availableCopies: number;
    isAvailable: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface GetBooksRequest {
    pageNumber: number;
    pageSize: number;
}

export interface GetPaginationBooksResponse {
    books: Book[];
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
}

export interface BookResponse {
    message: string;
    bookNames: string[];
}

export interface CreateBookRequest {
    isbn: string;
    title: string;
    author: string;
    publisher: string;
    publicationYear: number;
    category: string;
    shelfLocation: string;
    totalCopies: number;
}

export interface UpdateBookRequest extends CreateBookRequest {}

export interface SearchBooksRequest {
    title?: string;
    author?: string;
    isbn?: string;
    category?: string;
    isAvailable?: boolean;
    pageNumber: number;
    pageSize: number;
    sortBy: string;
    sortDescending: boolean;
}

