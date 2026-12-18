import api from "./axios";

import type {
    Book,
    GetBooksRequest,
    GetPaginationBooksResponse,
    BookResponse,
    CreateBookRequest,
    UpdateBookRequest,
    SearchBooksRequest
} from "../types/book";

export const getBooks = async (
    request: GetBooksRequest
): Promise<GetPaginationBooksResponse> => {
    const response = await api.post<GetPaginationBooksResponse>(
        "/book/bulk",
        request
    );

    return response.data;
};

export const getBookById = async (id: number): Promise<Book> => {
    const response = await api.get<Book>(`/book/${id}`);
    return response.data;
};

export const searchBooks = async (
    request: SearchBooksRequest
): Promise<GetPaginationBooksResponse> => {
    const response = await api.get<GetPaginationBooksResponse>(
        "/book/search",
        { params: request }
    );

    return response.data;
};

export const createBooks = async (
    requests: CreateBookRequest[]
): Promise<BookResponse> => {
    const response = await api.post<BookResponse>("/book", requests);
    return response.data;
};

export const updateBook = async (
    id: number,
    request: UpdateBookRequest
): Promise<BookResponse> => {
    const response = await api.put<BookResponse>(
        `/book/${id}`,
        request
    );

    return response.data;
};

export const deleteBook = async (
    id: number
): Promise<BookResponse> => {
    const response = await api.delete<BookResponse>(`/book/${id}`);
    return response.data;
};

export const getDeletedBooks = async (): Promise<Book[]> => {
    const response = await api.get<Book[]>("/book/deleted");
    return response.data;
};

export const restoreBook = async (
    id: number
): Promise<{ message: string; bookNames: string[] }> => {
    const response = await api.put<{ message: string; bookNames: string[] }>(
        `/book/${id}/restore`
    );

    return response.data;
};
