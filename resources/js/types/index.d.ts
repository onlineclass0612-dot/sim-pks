export interface User {
    id: number;
    name: string;
    email: string;
    email_verified_at?: string;
    role?: string;
    phone_number?: string;
    wilayah_id?: string;
    tps_id?: number;
    wilayah?: {
        id: string;
        nama: string;
        tingkat?: string;
        parent_id?: string;
    };
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User;
    };
};

export * from './master';
export * from './user';
