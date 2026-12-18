
import api from "./axios";

import type {
    BorrowRequest,
    BorrowResponse,
    BorrowHistoryItem,
    ReturnBooksRequest
} from "../types/borrow";

export const borrowBooks = async (
    request: BorrowRequest
): Promise<BorrowResponse> => {
    const response = await api.post<BorrowResponse>(
        "/borrow",
        request
    );

    return response.data;
};

export const getMyBorrows = async (): Promise<BorrowHistoryItem[]> => {
    const response = await api.get<BorrowHistoryItem[]>(
        "/borrow/my-borrows"
    );

    return response.data;
};

export const returnBorrowedBooks = async (
    request: ReturnBooksRequest
): Promise<{ message: string }> => {
    const response = await api.put<{ message: string }>(
        "/borrow/details/return",
        request
    );

    return response.data;
};
