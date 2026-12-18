
export interface BorrowRequest {
    bookIds: number[];
}

export interface BorrowResponse {
    message: string;
    transactionId: number;
    borrowedAt: string;
    dueDate: string;
    bookNames: string[];
}

export interface BorrowHistoryItem {
    transactionId: number;
    borrowDetailId: number;
    bookId: number;
    bookTitle: string;
    userId: string;
    userName: string;
    borrowedAt: string;
    dueDate: string;
    returnedAt: string | null;
    status: string;
}

export interface ReturnBooksRequest {
    borrowDetailIds: number[];
}