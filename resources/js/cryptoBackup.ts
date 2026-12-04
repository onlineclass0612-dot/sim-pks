/**
 * Modul Backup Terenkripsi Zero-Knowledge SIM PKS
 * Menggunakan Algoritma Standar Militer AES-256-GCM & PBKDF2 (150.000 Iterasi)
 * Data dienkripsi murni di peramban klien sebelum meninggalkan perangkat.
 */

export interface EncryptedBackupEnvelope {
    app: 'SIM_PKS_BONDOWOSO';
    version: '2.0';
    algorithm: 'AES-256-GCM';
    kdf: 'PBKDF2-SHA256';
    iterations: number;
    salt: string;       // Hex string 16 bytes
    iv: string;         // Hex string 12 bytes
    ciphertext: string; // Hex string ciphertext + auth tag
    timestamp: string;
}

// Helper konversi ArrayBuffer atau Uint8Array ke Hex String
function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
    const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    return Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

// Helper konversi Hex String ke Uint8Array
function hexToBuffer(hex: string): Uint8Array {
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
        bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
    }
    return bytes;
}

/**
 * Turunkan Kunci AES-GCM 256-bit dari Passphrase Pengguna menggunakan PBKDF2
 */
async function deriveEncryptionKey(passphrase: string, salt: Uint8Array, iterations = 150000): Promise<CryptoKey> {
    const enc = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
        'raw',
        enc.encode(passphrase),
        { name: 'PBKDF2' },
        false,
        ['deriveKey']
    );

    return await window.crypto.subtle.deriveKey(
        {
            name: 'PBKDF2',
            salt: salt as any,
            iterations: iterations,
            hash: 'SHA-256',
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
    );
}

/**
 * Enkripsi Data JSON menjadi Amplop Cadangan Terenkripsi (.simpks)
 */
export async function encryptBackupData(data: any, passphrase: string): Promise<EncryptedBackupEnvelope> {
    if (!passphrase || passphrase.length < 6) {
        throw new Error('Kata kunci (passphrase) cadangan wajib minimal 6 karakter.');
    }

    const salt = window.crypto.getRandomValues(new Uint8Array(16));
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV standar AES-GCM
    const key = await deriveEncryptionKey(passphrase, salt, 150000);

    const enc = new TextEncoder();
    const encodedData = enc.encode(JSON.stringify(data));

    const ciphertextBuffer = await window.crypto.subtle.encrypt(
        {
            name: 'AES-GCM',
            iv: iv as any,
        },
        key,
        encodedData
    );

    return {
        app: 'SIM_PKS_BONDOWOSO',
        version: '2.0',
        algorithm: 'AES-256-GCM',
        kdf: 'PBKDF2-SHA256',
        iterations: 150000,
        salt: bufferToHex(salt),
        iv: bufferToHex(iv),
        ciphertext: bufferToHex(ciphertextBuffer),
        timestamp: new Date().toISOString(),
    };
}

/**
 * Dekripsi Amplop Cadangan Terenkripsi menggunakan Passphrase
 */
export async function decryptBackupData(envelope: EncryptedBackupEnvelope, passphrase: string): Promise<any> {
    if (envelope.app !== 'SIM_PKS_BONDOWOSO') {
        throw new Error('Berkas cadangan tidak valid (Format aplikasi tidak sesuai).');
    }

    const salt = hexToBuffer(envelope.salt);
    const iv = hexToBuffer(envelope.iv);
    const ciphertext = hexToBuffer(envelope.ciphertext);

    const key = await deriveEncryptionKey(passphrase, salt, envelope.iterations || 150000);

    try {
        const decryptedBuffer = await window.crypto.subtle.decrypt(
            {
                name: 'AES-GCM',
                iv: iv as any,
            },
            key,
            ciphertext as any
        );

        const dec = new TextDecoder();
        const jsonStr = dec.decode(decryptedBuffer);
        return JSON.parse(jsonStr);
    } catch (e) {
        throw new Error('Dekripsi gagal: Kata kunci (passphrase) salah atau berkas arsip telah mengalami manipulasi/kerusakan data.');
    }
}

/**
 * Picu Pengunduhan File Cadangan di Peramban
 */
export function downloadBackupFile(envelope: EncryptedBackupEnvelope, filename?: string) {
    const name = filename || `SIM_PKS_CADANGAN_${new Date().toISOString().slice(0, 10)}.simpks`;
    const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
