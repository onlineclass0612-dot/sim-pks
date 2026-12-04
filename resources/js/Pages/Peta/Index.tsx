import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SearchableSelect from '@/Components/SearchableSelect';
import { Head, router } from '@inertiajs/react';
import {
    Map as MapIcon,
    Filter,
    Users,
    Home,
    RotateCcw,
    CheckCircle2,
    Clock,
    AlertCircle,
    XCircle,
    Search,
    Layers,
    Compass,
    Maximize2,
    Minimize2,
    SlidersHorizontal,
    X,
} from 'lucide-react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

interface Pemilih {
    id: number;
    household_id: number;
    nama: string;
    jenis_kelamin: string;
    hubungan_keluarga: string;
    status_dukungan: 'pasti' | 'potensial' | 'ragu' | 'menolak' | 'belum_terpetakan';
}

interface Desa {
    id: string;
    parent_id: string;
    tingkat?: string;
    nama: string;
    dapil_id: number;
    parent?: {
        id: string;
        nama: string;
        dapil_id: number;
    };
}

interface Household {
    id: number;
    kk_sementara: string;
    kepala_keluarga_alias: string;
    rt: string;
    rw: string;
    alamat_patokan: string;
    latitude: string | number;
    longitude: string | number;
    desa_id: string;
    desa?: Desa;
    pemilih: Pemilih[];
}

interface Dapil {
    id: number;
    nama: string;
    nomor_urut: number;
    alokasi_kursi: number;
}

interface Kecamatan {
    id: string;
    nama: string;
    dapil_id: number;
}

interface BoundaryDapilEntry {
    kecamatan_id: string;
    nama: string;
    key: string;
    dapil_id: number | null;
    dapil_nama: string;
    dapil_nomor: number;
}

interface KecBoundaryFeature {
    nama: string;
    key: string;
    lat: number;
    lng: number;
    path: L.LatLngExpression[][] | L.LatLngExpression[][][];
}

interface DesaBoundaryFeature {
    nama: string;
    key: string;
    parent_nama: string;
    parent_key: string;
    lat: number;
    lng: number;
    path: L.LatLngExpression[][] | L.LatLngExpression[][][];
}

interface Stats {
    total_rumah: number;
    total_pemilih: number;
    pasti: number;
    potensial: number;
    ragu: number;
    menolak: number;
    belum_terpetakan: number;
}

interface Props {
    households: Household[];
    stats: Stats;
    dapilList: Dapil[];
    kecamatanList: Kecamatan[];
    desaList: Desa[];
    boundaryDapilMap?: BoundaryDapilEntry[];
    filters: {
        dapil_id: string;
        kecamatan_id: string;
        desa_id: string;
        status_dukungan: string;
        search: string;
    };
    userRole: string;
}

type SupportStatus = 'pasti' | 'potensial' | 'ragu' | 'menolak' | 'belum_terpetakan';

interface ProcessedPoint {
    raw: Household;
    lat: number;
    lng: number;
    dominantStatus: SupportStatus;
    pemilihCount: number;
    counts: Record<SupportStatus, number>;
}

const STATUS_CONFIG: Record<
    SupportStatus,
    { label: string; colorHex: string; bgClass: string; textClass: string; borderClass: string }
> = {
    pasti: {
        label: 'Pasti PKS',
        colorHex: '#10b981',
        bgClass: 'bg-emerald-500',
        textClass: 'text-emerald-700 dark:text-emerald-300',
        borderClass: 'border-emerald-500',
    },
    potensial: {
        label: 'Potensial',
        colorHex: '#3b82f6',
        bgClass: 'bg-blue-500',
        textClass: 'text-blue-700 dark:text-blue-300',
        borderClass: 'border-blue-500',
    },
    ragu: {
        label: 'Ragu-Ragu / Swing',
        colorHex: '#f59e0b',
        bgClass: 'bg-amber-500',
        textClass: 'text-amber-700 dark:text-amber-300',
        borderClass: 'border-amber-500',
    },
    menolak: {
        label: 'Menolak',
        colorHex: '#ef4444',
        bgClass: 'bg-red-500',
        textClass: 'text-red-700 dark:text-red-300',
        borderClass: 'border-red-500',
    },
    belum_terpetakan: {
        label: 'Belum Terpetakan',
        colorHex: '#64748b',
        bgClass: 'bg-slate-500',
        textClass: 'text-slate-700 dark:text-slate-300',
        borderClass: 'border-slate-500',
    },
};

const DAPIL_COLORS: Record<number, { fill: string; stroke: string; label: string }> = {
    1: { fill: '#FB923C', stroke: '#EA580C', label: 'Dapil 1' }, // Oranye Menyala
    2: { fill: '#8B5CF6', stroke: '#7C3AED', label: 'Dapil 2' }, // Ungu Pekat / Violet
    3: { fill: '#EC4899', stroke: '#DB2777', label: 'Dapil 3' }, // Magenta / Fuchsia (Kontras Hijau Ijen)
    4: { fill: '#3B82F6', stroke: '#1D4ED8', label: 'Dapil 4' }, // Biru Elektrik Pekat
    5: { fill: '#DC2626', stroke: '#991B1B', label: 'Dapil 5' }, // Merah Marun Pekat
};

function normKey(name: string): string {
    return (name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function resolveDominantStatus(counts: Record<SupportStatus, number>): SupportStatus {
    if (counts.pasti > 0 && counts.pasti >= counts.menolak && counts.pasti >= counts.potensial && counts.pasti >= counts.ragu) {
        return 'pasti';
    }
    if (counts.menolak > 0 && counts.menolak >= counts.pasti && counts.menolak >= counts.potensial && counts.menolak >= counts.ragu) {
        return 'menolak';
    }
    if (counts.potensial > 0 && counts.potensial >= counts.ragu) {
        return 'potensial';
    }
    if (counts.ragu > 0) {
        return 'ragu';
    }
    if (counts.pasti > 0) return 'pasti';
    if (counts.menolak > 0) return 'menolak';
    return 'belum_terpetakan';
}

function escapeHtml(str: string): string {
    return (str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Lazy Popup HTML builder — dipanggil HANYA saat titik rumah benar-benar diklik
function buildPopupHtml(h: Household): string {
    const pemilihRows = (h.pemilih || [])
        .map((p) => {
            const pConf = STATUS_CONFIG[p.status_dukungan] || STATUS_CONFIG.belum_terpetakan;
            return `
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:11px;padding:3px 0;border-bottom:1px dashed #e2e8f0;">
                    <span style="font-weight:600;color:#1e293b;">${escapeHtml(p.nama)} (${escapeHtml(p.jenis_kelamin)})</span>
                    <span style="font-size:10px;font-weight:700;color:${pConf.colorHex};padding:1px 6px;border-radius:9999px;background:#f8fafc;border:1px solid ${pConf.colorHex};">${pConf.label}</span>
                </div>
            `;
        })
        .join('');

    return `
        <div style="min-width:220px;max-width:280px;font-family:inherit;">
            <div style="margin-bottom:6px;">
                <span style="font-size:9px;font-weight:800;text-transform:uppercase;color:#ea580c;letter-spacing:0.5px;">${escapeHtml(h.kk_sementara)}</span>
                <h4 style="margin:0;font-size:13px;font-weight:800;color:#0f172a;">${escapeHtml(h.kepala_keluarga_alias || 'Keluarga Binaan')}</h4>
                <p style="margin:2px 0 0;font-size:10px;color:#64748b;">
                    RT ${escapeHtml(h.rt || '-')} / RW ${escapeHtml(h.rw || '-')} &bull; ${escapeHtml(h.desa?.nama || '')}, Kec. ${escapeHtml(h.desa?.parent?.nama || '')}
                </p>
                ${h.alamat_patokan ? `<p style="margin:3px 0 0;font-size:10px;color:#475569;font-style:italic;">Patokan: ${escapeHtml(h.alamat_patokan)}</p>` : ''}
            </div>
            <div style="margin-top:8px;">
                <span style="font-size:10px;font-weight:700;color:#64748b;text-transform:uppercase;">Daftar Pemilih (${h.pemilih?.length || 0}):</span>
                <div style="margin-top:4px;max-height:130px;overflow-y:auto;">
                    ${pemilihRows || '<p style="font-size:10px;color:#94a3b8;">Belum ada pemilih tercatat</p>'}
                </div>
            </div>
        </div>
    `;
}

// Ikon klaster ringan (hanya ~15-40 klaster di layar pada zoom jauh)
function createClusterIcon(count: number, status: SupportStatus): L.DivIcon {
    const conf = STATUS_CONFIG[status] || STATUS_CONFIG.belum_terpetakan;
    const size = count >= 100 ? 44 : count >= 30 ? 38 : 32;
    const html = `
        <div style="
            width:${size}px;
            height:${size}px;
            border-radius:9999px;
            background:${conf.colorHex};
            border:3px solid rgba(255,255,255,0.95);
            box-shadow:0 2px 6px rgba(0,0,0,0.28);
            display:flex;
            align-items:center;
            justify-content:center;
            color:#ffffff;
            font-weight:800;
            font-size:${count >= 100 ? 12 : 11}px;
            cursor:pointer;
        ">${count}</div>
    `;
    return L.divIcon({
        className: 'sim-pks-cluster-icon',
        html,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
}

export default function Index({
    households,
    stats,
    dapilList,
    kecamatanList,
    desaList,
    boundaryDapilMap = [],
    filters,
    userRole,
}: Props) {
    const [filterDapil, setFilterDapil] = useState(String(filters.dapil_id || ''));
    const [filterKecamatan, setFilterKecamatan] = useState(filters.kecamatan_id || '');
    const [filterDesa, setFilterDesa] = useState(filters.desa_id || '');
    const [filterStatus, setFilterStatus] = useState(filters.status_dukungan || 'all');
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedHousehold, setSelectedHousehold] = useState<Household | null>(null);

    // Saklar 3 Lapisan Garis Batas Wilayah
    const [showDapilBoundary, setShowDapilBoundary] = useState<boolean>(true);
    const [showKecBoundary, setShowKecBoundary] = useState<boolean>(true);
    const [showDesaBoundary, setShowDesaBoundary] = useState<boolean>(true);

    // State zoom, mode render aktif, dan panel melayang 4-sudut
    const [currentZoom, setCurrentZoom] = useState<number>(11);
    const [renderMode, setRenderMode] = useState<'cluster' | 'canvas'>('cluster');
    const [filterPanelOpen, setFilterPanelOpen] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
    );
    const [legendOpen, setLegendOpen] = useState<boolean>(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 768 : true
    );
    const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

    // Hitung jumlah filter aktif untuk badge indikator
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filterDapil) count++;
        if (filterKecamatan) count++;
        if (filterDesa) count++;
        if (filterStatus && filterStatus !== 'all') count++;
        if (searchQuery.trim()) count++;
        return count;
    }, [filterDapil, filterKecamatan, filterDesa, filterStatus, searchQuery]);

    // Tutup mode layar penuh dengan tombol Escape & perbarui ukuran peta otomatis
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && isFullscreen) {
                setIsFullscreen(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        const rafId = requestAnimationFrame(() => {
            mapInstanceRef.current?.invalidateSize({ animate: false });
        });
        const timer = setTimeout(() => {
            mapInstanceRef.current?.invalidateSize({ animate: false });
        }, 150);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            cancelAnimationFrame(rafId);
            clearTimeout(timer);
        };
    }, [isFullscreen]);

    // Data GeoJSON batas wilayah (di-cache di state)
    const [kecBoundaries, setKecBoundaries] = useState<KecBoundaryFeature[]>([]);
    const [desaBoundaries, setDesaBoundaries] = useState<DesaBoundaryFeature[] | null>(null);
    const [loadingDesaGeo, setLoadingDesaGeo] = useState<boolean>(false);

    // Refs Leaflet
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const mapInstanceRef = useRef<L.Map | null>(null);
    const canvasRendererRef = useRef<L.Canvas | null>(null);
    const dapilLayerRef = useRef<L.LayerGroup | null>(null);
    const kecLayerRef = useRef<L.LayerGroup | null>(null);
    const desaLayerRef = useRef<L.LayerGroup | null>(null);
    const pointsLayerRef = useRef<L.LayerGroup | null>(null);
    const hasInitialFitRef = useRef<boolean>(false);
    const desaFetchStartedRef = useRef<boolean>(false);

    // Sinkronisasi state filter saat props berubah
    useEffect(() => {
        setFilterDapil(String(filters.dapil_id || ''));
        setFilterKecamatan(filters.kecamatan_id || '');
        setFilterDesa(filters.desa_id || '');
        setFilterStatus(filters.status_dukungan || 'all');
        setSearchQuery(filters.search || '');
    }, [filters.dapil_id, filters.kecamatan_id, filters.desa_id, filters.status_dukungan, filters.search]);

    const isDapilLocked = userRole === 'admin_dpc' || userRole === 'operator_dpra' || userRole === 'relawan';
    const isKecamatanLocked = userRole === 'admin_dpc' || userRole === 'operator_dpra' || userRole === 'relawan';
    const isDesaLocked = userRole === 'operator_dpra' || (userRole === 'relawan' && desaList.length <= 1);

    // Cascading Dropdown Options
    const filteredKecamatanOptions = useMemo(() => {
        if (!filterDapil) return kecamatanList;
        return kecamatanList.filter((k) => String(k.dapil_id) === String(filterDapil));
    }, [filterDapil, kecamatanList]);

    const filteredDesaOptions = useMemo(() => {
        if (filterKecamatan) {
            return desaList.filter((d) => d.parent_id === filterKecamatan);
        }
        if (filterDapil) {
            return desaList.filter((d) => String(d.dapil_id) === String(filterDapil));
        }
        return desaList;
    }, [filterDapil, filterKecamatan, desaList]);

    // Lookup cepat Kecamatan Key -> Info Dapil & ID DB
    const dapilLookup = useMemo(() => {
        const map = new Map<string, BoundaryDapilEntry>();
        boundaryDapilMap.forEach((entry) => {
            map.set(entry.key, entry);
        });
        return map;
    }, [boundaryDapilMap]);

    // Pre-proses seluruh titik rumah SEKALI saja setiap kali data households berubah
    const processedPoints = useMemo<ProcessedPoint[]>(() => {
        const list: ProcessedPoint[] = [];
        for (let i = 0; i < households.length; i++) {
            const h = households[i];
            const lat = Number(h.latitude);
            const lng = Number(h.longitude);
            if (!h.latitude || !h.longitude || Number.isNaN(lat) || Number.isNaN(lng)) continue;

            const counts: Record<SupportStatus, number> = {
                pasti: 0,
                potensial: 0,
                ragu: 0,
                menolak: 0,
                belum_terpetakan: 0,
            };

            const pemilihList = h.pemilih || [];
            for (let j = 0; j < pemilihList.length; j++) {
                const st = pemilihList[j].status_dukungan;
                if (counts[st] !== undefined) counts[st]++;
            }

            list.push({
                raw: h,
                lat,
                lng,
                dominantStatus: resolveDominantStatus(counts),
                pemilihCount: pemilihList.length,
                counts,
            });
        }
        return list;
    }, [households]);

    // Jalankan filter Inertia
    const applyFilters = useCallback(
        (next?: {
            dapil_id?: string;
            kecamatan_id?: string;
            desa_id?: string;
            status_dukungan?: string;
            search?: string;
        }) => {
            const dVal = next?.dapil_id !== undefined ? next.dapil_id : filterDapil;
            const kVal = next?.kecamatan_id !== undefined ? next.kecamatan_id : filterKecamatan;
            const dsVal = next?.desa_id !== undefined ? next.desa_id : filterDesa;
            const stVal = next?.status_dukungan !== undefined ? next.status_dukungan : filterStatus;
            const qVal = next?.search !== undefined ? next.search : searchQuery;

            router.get(
                route('peta.index'),
                {
                    dapil_id: dVal,
                    kecamatan_id: kVal,
                    desa_id: dsVal,
                    status_dukungan: stVal,
                    search: qVal,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                }
            );
        },
        [filterDapil, filterKecamatan, filterDesa, filterStatus, searchQuery]
    );

    const handleReset = () => {
        setFilterDapil('');
        setFilterKecamatan('');
        setFilterDesa('');
        setFilterStatus('all');
        setSearchQuery('');
        setSelectedHousehold(null);
        router.get(
            route('peta.index'),
            {},
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            }
        );
    };

    // 1. Muat batas Kecamatan Bondowoso (57 KB — instan) saat komponen mount
    useEffect(() => {
        let active = true;
        fetch('/geojson/bondowoso_kecamatan.json')
            .then((res) => (res.ok ? res.json() : []))
            .then((data: KecBoundaryFeature[]) => {
                if (active && Array.isArray(data)) {
                    setKecBoundaries(data);
                }
            })
            .catch(() => {});
        return () => {
            active = false;
        };
    }, []);

    // 2. Lazy-load batas Desa Bondowoso (323 KB) hanya saat dibutuhkan (toggle aktif & zoom >= 12 atau filter wilayah aktif)
    const shouldRenderDesaBoundary =
        showDesaBoundary &&
        (currentZoom >= 12 || Boolean(filterDapil) || Boolean(filterKecamatan) || Boolean(filterDesa));

    useEffect(() => {
        if (!shouldRenderDesaBoundary || desaFetchStartedRef.current) return;
        desaFetchStartedRef.current = true;
        setLoadingDesaGeo(true);
        fetch('/geojson/bondowoso_desa.json')
            .then((res) => (res.ok ? res.json() : []))
            .then((data: DesaBoundaryFeature[]) => {
                if (Array.isArray(data)) {
                    setDesaBoundaries(data);
                }
            })
            .catch(() => {
                desaFetchStartedRef.current = false;
            })
            .finally(() => {
                setLoadingDesaGeo(false);
            });
    }, [shouldRenderDesaBoundary]);

    // 3. Inisialisasi Peta Leaflet dengan Canvas Renderer (sekali saja saat mount)
    useEffect(() => {
        if (!mapContainerRef.current || mapInstanceRef.current) return;

        const canvasRenderer = L.canvas({ padding: 0.5 });
        const map = L.map(mapContainerRef.current, {
            center: [-7.9135, 113.8214],
            zoom: 11,
            preferCanvas: true,
            renderer: canvasRenderer,
            zoomControl: false,
        });

        // Pindahkan tombol Zoom + / - ke kanan bawah (pola Google Maps, bebas tabrakan dengan panel filter kiri atas)
        L.control.zoom({ position: 'bottomright' }).addTo(map);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
            maxZoom: 19,
        }).addTo(map);

        const dapilLayer = L.layerGroup().addTo(map);
        const kecLayer = L.layerGroup().addTo(map);
        const desaLayer = L.layerGroup().addTo(map);
        const pointsLayer = L.layerGroup().addTo(map);

        canvasRendererRef.current = canvasRenderer;
        mapInstanceRef.current = map;
        dapilLayerRef.current = dapilLayer;
        kecLayerRef.current = kecLayer;
        desaLayerRef.current = desaLayer;
        pointsLayerRef.current = pointsLayer;

        const handleZoomEnd = () => {
            setCurrentZoom(map.getZoom());
        };
        map.on('zoomend', handleZoomEnd);

        return () => {
            map.off('zoomend', handleZoomEnd);
            map.remove();
            mapInstanceRef.current = null;
            canvasRendererRef.current = null;
            dapilLayerRef.current = null;
            kecLayerRef.current = null;
            desaLayerRef.current = null;
            pointsLayerRef.current = null;
        };
    }, []);

    // 4. Render Lapisan Batas Dapil & Batas Kecamatan di atas Canvas (sangat ringan, 23 poligon)
    useEffect(() => {
        const map = mapInstanceRef.current;
        const renderer = canvasRendererRef.current;
        const dapilLayer = dapilLayerRef.current;
        const kecLayer = kecLayerRef.current;
        if (!map || !renderer || !dapilLayer || !kecLayer) return;

        dapilLayer.clearLayers();
        kecLayer.clearLayers();

        if (kecBoundaries.length === 0) return;

        const selectedKecObj = kecamatanList.find((k) => k.id === filterKecamatan);
        const selectedKecKey = selectedKecObj ? normKey(selectedKecObj.nama) : '';

        // Akumulasi pusat label per Dapil
        const dapilCenters = new Map<number, { latSum: number; lngSum: number; count: number; name: string }>();

        // PASS 1: Gambar seluruh Garis Halo Putih (Casing) di lapisan paling bawah
        if (showDapilBoundary) {
            kecBoundaries.forEach((feat) => {
                const dbInfo = dapilLookup.get(feat.key);
                const dapilNomor = dbInfo?.dapil_nomor || 0;
                if (dapilNomor <= 0) return;

                const dapilIdStr = dbInfo?.dapil_id ? String(dbInfo.dapil_id) : '';
                const isSelectedDapil = filterDapil && dapilIdStr === String(filterDapil);
                const dimByDapil = Boolean(filterDapil && !isSelectedDapil);

                const haloPoly = L.polygon(feat.path, {
                    renderer,
                    color: '#ffffff',
                    weight: isSelectedDapil ? 6.5 : 5.5,
                    opacity: dimByDapil ? 0.2 : 0.92,
                    fill: false,
                    interactive: false,
                });
                dapilLayer.addLayer(haloPoly);
            });
        }

        // PASS 2: Gambar seluruh Garis Warna Mencolok & Arsiran Blok per Dapil di atas Halo Putih
        if (showDapilBoundary) {
            kecBoundaries.forEach((feat) => {
                const dbInfo = dapilLookup.get(feat.key);
                const dapilNomor = dbInfo?.dapil_nomor || 0;
                if (dapilNomor <= 0) return;

                const dapilIdStr = dbInfo?.dapil_id ? String(dbInfo.dapil_id) : '';
                const isSelectedDapil = filterDapil && dapilIdStr === String(filterDapil);
                const dimByDapil = Boolean(filterDapil && !isSelectedDapil);
                const dColor = DAPIL_COLORS[dapilNomor] || { fill: '#94a3b8', stroke: '#475569', label: `Dapil ${dapilNomor}` };

                const dapilPoly = L.polygon(feat.path, {
                    renderer,
                    color: dColor.stroke,
                    weight: isSelectedDapil ? 4.2 : 3.4,
                    opacity: dimByDapil ? 0.22 : 0.96,
                    fillColor: dColor.fill,
                    fillOpacity: dimByDapil ? 0.03 : isSelectedDapil ? 0.2 : 0.13,
                    interactive: false,
                });
                dapilLayer.addLayer(dapilPoly);

                const existing = dapilCenters.get(dapilNomor) || {
                    latSum: 0,
                    lngSum: 0,
                    count: 0,
                    name: dbInfo?.dapil_nama || `DAPIL ${dapilNomor}`,
                };
                existing.latSum += feat.lat;
                existing.lngSum += feat.lng;
                existing.count += 1;
                dapilCenters.set(dapilNomor, existing);
            });
        }

        // PASS 3: Gambar seluruh Poligon Interaktif Kecamatan di atas lapisan Dapil (tanpa warna hitam)
        if (showKecBoundary) {
            kecBoundaries.forEach((feat) => {
                const dbInfo = dapilLookup.get(feat.key);
                const dapilNomor = dbInfo?.dapil_nomor || 0;
                const dapilIdStr = dbInfo?.dapil_id ? String(dbInfo.dapil_id) : '';
                const isSelectedDapil = filterDapil && dapilIdStr === String(filterDapil);
                const isSelectedKec = selectedKecKey && feat.key === selectedKecKey;
                const dimByDapil = Boolean(filterDapil && !isSelectedDapil);
                const dColor = DAPIL_COLORS[dapilNomor] || { fill: '#f97316', stroke: '#ea580c', label: '' };

                const defaultWeight = isSelectedKec ? 3.5 : showDapilBoundary ? 1.0 : 1.8;
                const defaultColor = isSelectedKec ? dColor.stroke : showDapilBoundary ? dColor.stroke : '#475569';
                const defaultOpacity = dimByDapil ? 0.18 : isSelectedKec ? 1 : showDapilBoundary ? 0.45 : 0.78;
                const defaultDash = !isSelectedKec && showDapilBoundary ? '4, 3' : undefined;
                const defaultFillOpacity = isSelectedKec ? 0.18 : 0.0;

                const kecPoly = L.polygon(feat.path, {
                    renderer,
                    color: defaultColor,
                    weight: defaultWeight,
                    opacity: defaultOpacity,
                    dashArray: defaultDash,
                    fillColor: dColor.fill,
                    fillOpacity: defaultFillOpacity,
                    interactive: !shouldRenderDesaBoundary,
                });

                if (!shouldRenderDesaBoundary) {
                    const tooltipText = dbInfo?.dapil_nama
                        ? `<strong>Kec. ${escapeHtml(feat.nama)}</strong><br/><span style="font-size:10px;color:${dColor.stroke};font-weight:700;">${escapeHtml(dbInfo.dapil_nama)}</span>`
                        : `<strong>Kec. ${escapeHtml(feat.nama)}</strong>`;

                    kecPoly.bindTooltip(tooltipText, {
                        sticky: true,
                        direction: 'top',
                        opacity: 0.95,
                    });

                    kecPoly.on('mouseover', () => {
                        kecPoly.setStyle({
                            weight: 3.4,
                            color: dColor.stroke,
                            opacity: 1,
                            dashArray: undefined,
                            fillColor: dColor.fill,
                            fillOpacity: 0.22,
                        });
                        kecPoly.bringToFront();
                    });

                    kecPoly.on('mouseout', () => {
                        kecPoly.setStyle({
                            weight: defaultWeight,
                            color: defaultColor,
                            opacity: defaultOpacity,
                            dashArray: defaultDash,
                            fillColor: dColor.fill,
                            fillOpacity: defaultFillOpacity,
                        });
                    });

                    kecPoly.on('click', () => {
                        map.fitBounds(kecPoly.getBounds(), { padding: [36, 36], maxZoom: 14 });
                    });
                }

                kecLayer.addLayer(kecPoly);
                if (isSelectedKec) {
                    kecPoly.bringToFront();
                }

                // Badge Nama Kecamatan (tanpa awalan "Kec.") berwarna sesuai Dapil pada Zoom 11-13
                if (currentZoom >= 11 && currentZoom <= 13) {
                    const kecLabel = dbInfo?.nama || feat.nama;
                    const badgeDimmed = Boolean((filterDapil && !isSelectedDapil) || (selectedKecKey && !isSelectedKec));
                    const kecBadge = L.marker([feat.lat, feat.lng], {
                        interactive: false,
                        icon: L.divIcon({
                            className: 'sim-pks-kec-label',
                            html: `<div style="
                                display:inline-block;
                                width:max-content;
                                background:${dColor.stroke};
                                border:${isSelectedKec ? '2px' : '1.5px'} solid #ffffff;
                                color:#ffffff;
                                font-size:${isSelectedKec ? 10.5 : 9.5}px;
                                font-weight:700;
                                line-height:1.15;
                                padding:2px 7px;
                                border-radius:9999px;
                                white-space:nowrap;
                                opacity:${badgeDimmed ? 0.8 : 0.96};
                                box-shadow:0 1px 4px rgba(0,0,0,0.3);
                                transform:translate(-50%,-50%);
                            ">${escapeHtml(kecLabel)}</div>`,
                            iconSize: [0, 0],
                        }),
                    });
                    kecLayer.addLayer(kecBadge);
                }
            });
        }

        // Label Kapsul Dapil pada Zoom Sangat Jauh (<= 10) atau saat Batas Kecamatan dimatikan (<= 11)
        if (showDapilBoundary && (currentZoom <= 10 || (!showKecBoundary && currentZoom <= 11))) {
            dapilCenters.forEach((info, nomor) => {
                const dColor = DAPIL_COLORS[nomor] || { fill: '#475569', stroke: '#334155', label: `Dapil ${nomor}` };
                const labelMarker = L.marker([info.latSum / info.count, info.lngSum / info.count], {
                    interactive: false,
                    icon: L.divIcon({
                        className: 'sim-pks-dapil-label',
                        html: `<div style="
                            display:inline-block;
                            width:max-content;
                            background:${dColor.stroke};
                            border:2px solid #ffffff;
                            color:#ffffff;
                            font-size:10px;
                            font-weight:800;
                            line-height:1.2;
                            letter-spacing:0.3px;
                            padding:3px 9px;
                            border-radius:9999px;
                            white-space:nowrap;
                            box-shadow:0 2px 6px rgba(0,0,0,0.3);
                            transform:translate(-50%,-50%);
                        ">DAPIL ${nomor}</div>`,
                        iconSize: [0, 0],
                    }),
                });
                dapilLayer.addLayer(labelMarker);
            });
        }
    }, [kecBoundaries, dapilLookup, showDapilBoundary, showKecBoundary, shouldRenderDesaBoundary, filterDapil, filterKecamatan, kecamatanList, currentZoom]);

    // 5. Render Lapisan Batas Desa/Kelurahan (219 Poligon — Lazy & Filtered)
    useEffect(() => {
        const map = mapInstanceRef.current;
        const renderer = canvasRendererRef.current;
        const desaLayer = desaLayerRef.current;
        if (!map || !renderer || !desaLayer) return;

        desaLayer.clearLayers();

        if (!shouldRenderDesaBoundary || !desaBoundaries || desaBoundaries.length === 0) return;

        const selectedKecObj = kecamatanList.find((k) => k.id === filterKecamatan);
        const selectedKecKey = selectedKecObj ? normKey(selectedKecObj.nama) : '';

        const selectedDesaObj = desaList.find((d) => d.id === filterDesa);
        const selectedDesaKey = selectedDesaObj ? normKey(selectedDesaObj.nama) : '';
        const selectedDesaParentObj = selectedDesaObj
            ? kecamatanList.find((k) => k.id === selectedDesaObj.parent_id)
            : undefined;
        const selectedDesaParentKey = selectedDesaParentObj ? normKey(selectedDesaParentObj.nama) : selectedKecKey;

        // Saring poligon desa agar rapi & akurat sesuai filter Dapil/Kecamatan/Desa aktif
        const visibleDesas = desaBoundaries.filter((d) => {
            if (selectedKecKey) return d.parent_key === selectedKecKey;
            if (selectedDesaParentKey) return d.parent_key === selectedDesaParentKey;
            if (filterDapil) {
                const parentInfo = dapilLookup.get(d.parent_key);
                return parentInfo && String(parentInfo.dapil_id) === String(filterDapil);
            }
            return true;
        });

        visibleDesas.forEach((feat) => {
            const isSelectedDesa = Boolean(
                selectedDesaKey &&
                    feat.key === selectedDesaKey &&
                    (!selectedDesaParentKey || feat.parent_key === selectedDesaParentKey)
            );
            const baseWeight = isSelectedDesa ? 3.2 : 1.5;
            const baseColor = isSelectedDesa ? '#ea580c' : '#334155';
            const baseOpacity = isSelectedDesa ? 1 : 0.78;
            const baseDash = isSelectedDesa ? undefined : '5, 4';
            const baseFillOpacity = isSelectedDesa ? 0.2 : 0.0;

            const desaPoly = L.polygon(feat.path, {
                renderer,
                color: baseColor,
                weight: baseWeight,
                opacity: baseOpacity,
                dashArray: baseDash,
                fillColor: isSelectedDesa ? '#f97316' : '#64748b',
                fillOpacity: baseFillOpacity,
            });

            desaPoly.bindTooltip(
                `<strong>Desa ${escapeHtml(feat.nama)}</strong><br/><span style="font-size:10px;color:#64748b;">Kec. ${escapeHtml(feat.parent_nama)}</span>`,
                { sticky: true, direction: 'top', opacity: 0.95 }
            );

            desaPoly.on('mouseover', () => {
                desaPoly.setStyle({
                    weight: 2.6,
                    color: '#ea580c',
                    opacity: 0.95,
                    dashArray: undefined,
                    fillColor: '#f97316',
                    fillOpacity: 0.16,
                });
                desaPoly.bringToFront();
            });

            desaPoly.on('mouseout', () => {
                desaPoly.setStyle({
                    weight: baseWeight,
                    color: baseColor,
                    opacity: baseOpacity,
                    dashArray: baseDash,
                    fillColor: isSelectedDesa ? '#f97316' : '#64748b',
                    fillOpacity: baseFillOpacity,
                });
            });

            desaPoly.on('click', () => {
                map.fitBounds(desaPoly.getBounds(), { padding: [40, 40], maxZoom: 15 });
            });

            desaLayer.addLayer(desaPoly);
            if (isSelectedDesa) {
                desaPoly.bringToFront();
            }
        });
    }, [shouldRenderDesaBoundary, desaBoundaries, filterDapil, filterKecamatan, filterDesa, kecamatanList, desaList, dapilLookup]);

    // 6. Mesin Render Titik Hybrid (Klaster saat zoom jauh, Canvas L.circleMarker saat zoom dekat) + Viewport Culling
    const renderHybridPoints = useCallback(() => {
        const map = mapInstanceRef.current;
        const renderer = canvasRendererRef.current;
        const pointsLayer = pointsLayerRef.current;
        if (!map || !renderer || !pointsLayer) return;

        pointsLayer.clearLayers();

        if (processedPoints.length === 0) return;

        const zoom = map.getZoom();
        const paddedBounds = map.getBounds().pad(0.25);

        // Viewport Culling: hanya memproses titik yang berada di sekitar layar aktif
        const visible: ProcessedPoint[] = [];
        for (let i = 0; i < processedPoints.length; i++) {
            const pt = processedPoints[i];
            if (paddedBounds.contains([pt.lat, pt.lng])) {
                visible.push(pt);
            }
        }

        const useCluster = zoom < 14 && visible.length > 55;
        setRenderMode(useCluster ? 'cluster' : 'canvas');

        if (useCluster) {
            // Spatial Grid Clustering Berbasis Piksel Layar (O(N) — < 2ms untuk ribuan titik)
            const cellSize = 62;
            const buckets = new Map<
                string,
                {
                    points: ProcessedPoint[];
                    latSum: number;
                    lngSum: number;
                    pemilihTotal: number;
                    counts: Record<SupportStatus, number>;
                }
            >();

            for (let i = 0; i < visible.length; i++) {
                const pt = visible[i];
                const px = map.latLngToLayerPoint([pt.lat, pt.lng]);
                const gx = Math.floor(px.x / cellSize);
                const gy = Math.floor(px.y / cellSize);
                const key = `${gx}:${gy}`;

                let bucket = buckets.get(key);
                if (!bucket) {
                    bucket = {
                        points: [],
                        latSum: 0,
                        lngSum: 0,
                        pemilihTotal: 0,
                        counts: { pasti: 0, potensial: 0, ragu: 0, menolak: 0, belum_terpetakan: 0 },
                    };
                    buckets.set(key, bucket);
                }

                bucket.points.push(pt);
                bucket.latSum += pt.lat;
                bucket.lngSum += pt.lng;
                bucket.pemilihTotal += pt.pemilihCount;
                bucket.counts.pasti += pt.counts.pasti;
                bucket.counts.potensial += pt.counts.potensial;
                bucket.counts.ragu += pt.counts.ragu;
                bucket.counts.menolak += pt.counts.menolak;
                bucket.counts.belum_terpetakan += pt.counts.belum_terpetakan;
            }

            buckets.forEach((bucket) => {
                const count = bucket.points.length;
                if (count === 1) {
                    const pt = bucket.points[0];
                    const conf = STATUS_CONFIG[pt.dominantStatus] || STATUS_CONFIG.belum_terpetakan;
                    const circle = L.circleMarker([pt.lat, pt.lng], {
                        renderer,
                        radius: 6.5,
                        fillColor: conf.colorHex,
                        color: '#ffffff',
                        weight: 1.8,
                        fillOpacity: 0.92,
                    });
                    circle.on('click', () => {
                        circle.bindPopup(buildPopupHtml(pt.raw), { maxWidth: 300 }).openPopup();
                        setSelectedHousehold(pt.raw);
                    });
                    pointsLayer.addLayer(circle);
                    return;
                }

                const centerLat = bucket.latSum / count;
                const centerLng = bucket.lngSum / count;
                const dominant = resolveDominantStatus(bucket.counts);
                const clusterMarker = L.marker([centerLat, centerLng], {
                    icon: createClusterIcon(count, dominant),
                });

                clusterMarker.bindTooltip(
                    `<strong>${count} Rumah</strong> (${bucket.pemilihTotal} Pemilih)<br/>` +
                        `<span style="font-size:10px;color:#10b981;">Pasti: ${bucket.counts.pasti}</span> &bull; ` +
                        `<span style="font-size:10px;color:#3b82f6;">Potensial: ${bucket.counts.potensial}</span> &bull; ` +
                        `<span style="font-size:10px;color:#f59e0b;">Ragu: ${bucket.counts.ragu}</span> &bull; ` +
                        `<span style="font-size:10px;color:#ef4444;">Menolak: ${bucket.counts.menolak}</span><br/>` +
                        `<span style="font-size:10px;color:#64748b;">Klik untuk memperbesar area</span>`,
                    { direction: 'top', offset: [0, -14], opacity: 0.95 }
                );

                clusterMarker.on('click', () => {
                    const bounds = L.latLngBounds(bucket.points.map((p) => [p.lat, p.lng] as [number, number]));
                    map.flyToBounds(bounds, {
                        padding: [60, 60],
                        maxZoom: Math.max(zoom + 2, 15),
                        duration: 0.45,
                    });
                });

                pointsLayer.addLayer(clusterMarker);
            });
        } else {
            // Mode Canvas Individual — 100% HTML5 Canvas (ZERO DOM lag, 60 FPS!)
            for (let i = 0; i < visible.length; i++) {
                const pt = visible[i];
                const conf = STATUS_CONFIG[pt.dominantStatus] || STATUS_CONFIG.belum_terpetakan;
                const radius = pt.pemilihCount >= 5 ? 8 : pt.pemilihCount >= 3 ? 7 : 6;

                const circle = L.circleMarker([pt.lat, pt.lng], {
                    renderer,
                    radius,
                    fillColor: conf.colorHex,
                    color: '#ffffff',
                    weight: 2,
                    fillOpacity: 0.92,
                });

                circle.on('mouseover', () => {
                    circle.setStyle({ radius: radius + 2, weight: 2.5 });
                    if (!circle.getTooltip()) {
                        circle
                            .bindTooltip(
                                `<strong>${escapeHtml(pt.raw.kepala_keluarga_alias || 'Keluarga')}</strong> (${pt.pemilihCount} jiwa) &bull; ${conf.label}`,
                                { direction: 'top', offset: [0, -6] }
                            )
                            .openTooltip();
                    }
                });

                circle.on('mouseout', () => {
                    circle.setStyle({ radius, weight: 2 });
                });

                // Lazy Popup: HTML popup baru dirangkai saat titik benar-benar diklik
                circle.on('click', () => {
                    circle.bindPopup(buildPopupHtml(pt.raw), { maxWidth: 300 }).openPopup();
                    setSelectedHousehold(pt.raw);
                });

                pointsLayer.addLayer(circle);
            }
        }
    }, [processedPoints]);

    // Hubungkan renderHybridPoints dengan event moveend & zoomend Leaflet
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;

        renderHybridPoints();
        map.on('moveend zoomend', renderHybridPoints);

        return () => {
            map.off('moveend zoomend', renderHybridPoints);
        };
    }, [renderHybridPoints]);

    // 7. Auto Fit Bounds ketika data hasil filter berubah
    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;

        if (processedPoints.length > 0) {
            const latLngs = processedPoints.map((p) => [p.lat, p.lng] as [number, number]);
            const bounds = L.latLngBounds(latLngs);
            if (bounds.isValid()) {
                map.fitBounds(bounds, {
                    padding: [45, 45],
                    maxZoom: filterDesa ? 15 : filterKecamatan ? 13 : 12,
                });
                hasInitialFitRef.current = true;
            }
        } else if (!hasInitialFitRef.current) {
            map.setView([-7.9135, 113.8214], 11);
        }

        const timer = setTimeout(() => {
            map.invalidateSize();
            renderHybridPoints();
        }, 250);

        return () => clearTimeout(timer);
    }, [processedPoints, filterKecamatan, filterDesa, renderHybridPoints]);

    const handleFitAll = () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        if (processedPoints.length > 0) {
            const bounds = L.latLngBounds(processedPoints.map((p) => [p.lat, p.lng] as [number, number]));
            if (bounds.isValid()) {
                map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
                return;
            }
        }
        map.setView([-7.9135, 113.8214], 11);
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-lg sm:text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <MapIcon className="w-5 h-5 text-orange-600 shrink-0" />
                    Peta Sebaran Suara & Basis Pemilih
                </h2>
            }
        >
            <Head title="Peta Sebaran Suara & Geospasial Kunjungan - SIM PKS" />

            <div className="py-3 sm:py-4 px-3 sm:px-4 max-w-7xl mx-auto space-y-3 pb-24 md:pb-5">
                {/* KPI Cards Ringkas (1 Baris Padat di Desktop) */}
                <div className="grid grid-cols-3 lg:grid-cols-6 gap-2">
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 shadow-xs">
                        <div className="flex items-center justify-between text-neutral-500">
                            <span className="text-[10px] font-bold uppercase tracking-wider">Rumah</span>
                            <Home className="w-3.5 h-3.5 text-orange-500" />
                        </div>
                        <p className="text-base sm:text-lg font-black text-neutral-900 dark:text-white leading-tight mt-0.5">
                            {stats.total_rumah.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl px-3 py-2 shadow-xs">
                        <div className="flex items-center justify-between text-neutral-500">
                            <span className="text-[10px] font-bold uppercase tracking-wider">Pemilih</span>
                            <Users className="w-3.5 h-3.5 text-indigo-500" />
                        </div>
                        <p className="text-base sm:text-lg font-black text-neutral-900 dark:text-white leading-tight mt-0.5">
                            {stats.total_pemilih.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800/40 rounded-xl px-3 py-2 shadow-xs">
                        <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400">
                            <span className="text-[10px] font-bold uppercase tracking-wider">Pasti PKS</span>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                        </div>
                        <p className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-300 leading-tight mt-0.5">
                            {stats.pasti.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/40 rounded-xl px-3 py-2 shadow-xs">
                        <div className="flex items-center justify-between text-blue-600 dark:text-blue-400">
                            <span className="text-[10px] font-bold uppercase tracking-wider">Potensial</span>
                            <Clock className="w-3.5 h-3.5" />
                        </div>
                        <p className="text-base sm:text-lg font-black text-blue-700 dark:text-blue-300 leading-tight mt-0.5">
                            {stats.potensial.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 rounded-xl px-3 py-2 shadow-xs">
                        <div className="flex items-center justify-between text-amber-600 dark:text-amber-400">
                            <span className="text-[10px] font-bold uppercase tracking-wider">Ragu</span>
                            <AlertCircle className="w-3.5 h-3.5" />
                        </div>
                        <p className="text-base sm:text-lg font-black text-amber-700 dark:text-amber-300 leading-tight mt-0.5">
                            {stats.ragu.toLocaleString('id-ID')}
                        </p>
                    </div>

                    <div className="bg-red-50/60 dark:bg-red-950/20 border border-red-200 dark:border-red-800/40 rounded-xl px-3 py-2 shadow-xs">
                        <div className="flex items-center justify-between text-red-600 dark:text-red-400">
                            <span className="text-[10px] font-bold uppercase tracking-wider">Menolak</span>
                            <XCircle className="w-3.5 h-3.5" />
                        </div>
                        <p className="text-base sm:text-lg font-black text-red-700 dark:text-red-300 leading-tight mt-0.5">
                            {stats.menolak.toLocaleString('id-ID')}
                        </p>
                    </div>
                </div>

                {/* Kontainer Utama Peta Command Center (4-Sudut Overlay + Mode Layar Penuh) */}
                <div
                    className={
                        isFullscreen
                            ? 'fixed inset-0 z-50 w-full h-screen bg-white dark:bg-neutral-900 overflow-hidden'
                            : 'relative w-full h-[450px] sm:h-[490px] lg:h-[calc(100vh-215px)] lg:min-h-[460px] bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs'
                    }
                >
                    {/* Elemen Peta Leaflet — className WAJIB statis agar React tidak menghapus class internal Leaflet (leaflet-container) saat Layar Penuh */}
                    <div ref={mapContainerRef} className="w-full h-full z-0" />

                    {/* SISI KIRI (ATAS & BAWAH): Flex Column Anti-Tabrakan untuk Panel Filter + Legenda */}
                    <div className="absolute top-3 bottom-3 left-3 z-20 flex flex-col justify-between items-start gap-2 pointer-events-none max-w-[calc(100%-1.5rem)]">
                        {/* SUDUT KIRI ATAS: Panel Filter Wilayah & Saklar Garis Wilayah (Collapsible) */}
                        <div
                            className="min-h-0 flex flex-col items-start pointer-events-none"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                            onWheel={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                        >
                            {!filterPanelOpen ? (
                                <div className="flex items-center gap-1.5 pointer-events-auto">
                                    <button
                                        type="button"
                                        onClick={() => setFilterPanelOpen(true)}
                                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 shadow-lg text-xs font-bold text-neutral-800 dark:text-neutral-100 hover:bg-orange-50 dark:hover:bg-neutral-800 transition cursor-pointer"
                                    >
                                        <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
                                        <span>Filter &amp; Wilayah</span>
                                        {activeFilterCount > 0 && (
                                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-orange-600 text-white leading-none">
                                                {activeFilterCount}
                                            </span>
                                        )}
                                    </button>
                                    {activeFilterCount > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleReset}
                                            title="Reset Filter"
                                            className="p-2 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 shadow-lg text-neutral-600 dark:text-neutral-300 hover:text-orange-600 transition cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="pointer-events-auto w-[272px] sm:w-[290px] max-h-full overflow-y-auto bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xl p-3 space-y-2.5">
                                {/* Header Panel Filter */}
                                <div className="flex items-center justify-between gap-2 pb-2 border-b border-neutral-200/80 dark:border-neutral-800">
                                    <div className="flex items-center gap-1.5">
                                        <SlidersHorizontal className="w-3.5 h-3.5 text-orange-600" />
                                        <span className="text-xs font-extrabold text-neutral-900 dark:text-white">
                                            Filter &amp; Wilayah
                                        </span>
                                        {activeFilterCount > 0 && (
                                            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-orange-100 text-orange-700 dark:bg-orange-950/60 dark:text-orange-300 leading-none">
                                                {activeFilterCount}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1">
                                        {activeFilterCount > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleReset}
                                                title="Reset Semua Filter"
                                                className="p-1 rounded-lg text-neutral-500 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-neutral-800 transition cursor-pointer"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" />
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setFilterPanelOpen(false)}
                                            title="Lipat Panel Filter"
                                            className="p-1 rounded-lg text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>

                                {/* Pencarian Teks */}
                                <div className="flex items-center gap-1.5">
                                    <div className="relative flex-1">
                                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') applyFilters({ search: searchQuery });
                                            }}
                                            placeholder="Cari nama, KK, patokan..."
                                            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/70 text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-hidden"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => applyFilters()}
                                        title="Cari"
                                        className="px-2.5 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shrink-0 cursor-pointer"
                                    >
                                        <Filter className="w-3.5 h-3.5" />
                                    </button>
                                </div>

                                {/* Dropdown Bertingkat: Dapil -> Kecamatan -> Desa -> Sentimen */}
                                <div className="space-y-1.5">
                                    <SearchableSelect
                                        size="sm"
                                        value={isDapilLocked && dapilList.length === 1 ? String(dapilList[0].id) : filterDapil}
                                        disabled={isDapilLocked}
                                        placeholder="Semua Dapil"
                                        searchable={false}
                                        options={[
                                            ...(!isDapilLocked ? [{ value: '', label: 'Semua Dapil' }] : []),
                                            ...dapilList.map((dapil) => ({
                                                value: String(dapil.id),
                                                label: dapil.nama,
                                            })),
                                        ]}
                                        onChange={(val) => {
                                            setFilterDapil(val);
                                            setFilterKecamatan('');
                                            setFilterDesa('');
                                            applyFilters({ dapil_id: val, kecamatan_id: '', desa_id: '' });
                                        }}
                                    />

                                    <SearchableSelect
                                        size="sm"
                                        value={
                                            isKecamatanLocked && filteredKecamatanOptions.length === 1
                                                ? filteredKecamatanOptions[0].id
                                                : filterKecamatan
                                        }
                                        disabled={isKecamatanLocked}
                                        placeholder="Semua Kecamatan"
                                        searchPlaceholder="Cari kecamatan..."
                                        options={[
                                            ...(!isKecamatanLocked ? [{ value: '', label: 'Semua Kecamatan' }] : []),
                                            ...filteredKecamatanOptions.map((kec) => ({
                                                value: kec.id,
                                                label: `Kec. ${kec.nama}`,
                                            })),
                                        ]}
                                        onChange={(val) => {
                                            setFilterKecamatan(val);
                                            setFilterDesa('');
                                            applyFilters({ kecamatan_id: val, desa_id: '' });
                                        }}
                                    />

                                    <SearchableSelect
                                        size="sm"
                                        value={
                                            isDesaLocked && filteredDesaOptions.length === 1
                                                ? filteredDesaOptions[0].id
                                                : filterDesa
                                        }
                                        disabled={isDesaLocked}
                                        placeholder="Semua Desa / Kelurahan"
                                        searchPlaceholder="Cari desa / kelurahan..."
                                        options={[
                                            ...(!isDesaLocked ? [{ value: '', label: 'Semua Desa / Kelurahan' }] : []),
                                            ...filteredDesaOptions.map((des) => ({
                                                value: des.id,
                                                label: des.nama,
                                            })),
                                        ]}
                                        onChange={(val) => {
                                            setFilterDesa(val);
                                            applyFilters({ desa_id: val });
                                        }}
                                    />

                                    <SearchableSelect
                                        size="sm"
                                        value={filterStatus}
                                        placeholder="Semua Sentimen Dukungan"
                                        searchable={false}
                                        options={[
                                            { value: 'all', label: 'Semua Sentimen Dukungan' },
                                            { value: 'pasti', label: 'Pasti PKS' },
                                            { value: 'potensial', label: 'Potensial' },
                                            { value: 'ragu', label: 'Ragu-Ragu / Swing' },
                                            { value: 'menolak', label: 'Menolak' },
                                        ]}
                                        onChange={(val) => {
                                            setFilterStatus(val);
                                            applyFilters({ status_dukungan: val });
                                        }}
                                    />
                                </div>

                                {/* Saklar Lapisan Garis Wilayah */}
                                <div className="pt-2 border-t border-neutral-200/80 dark:border-neutral-800 space-y-1.5">
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                                        Lapisan Garis Wilayah
                                    </span>
                                    <div className="grid grid-cols-1 gap-1 text-[11px]">
                                        <label className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={showDapilBoundary}
                                                onChange={(e) => setShowDapilBoundary(e.target.checked)}
                                                className="rounded border-neutral-300 text-orange-600 focus:ring-orange-500"
                                            />
                                            <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                                                Blok &amp; Garis Dapil (5)
                                            </span>
                                        </label>

                                        <label className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={showKecBoundary}
                                                onChange={(e) => setShowKecBoundary(e.target.checked)}
                                                className="rounded border-neutral-300 text-orange-600 focus:ring-orange-500"
                                            />
                                            <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                                                Batas &amp; Badge Kecamatan (23)
                                            </span>
                                        </label>

                                        <label className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                checked={showDesaBoundary}
                                                onChange={(e) => setShowDesaBoundary(e.target.checked)}
                                                className="rounded border-neutral-300 text-orange-600 focus:ring-orange-500"
                                            />
                                            <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                                                Batas Desa (219){loadingDesaGeo && ' ...'}
                                            </span>
                                        </label>
                                    </div>
                                    {showDesaBoundary && !shouldRenderDesaBoundary && (
                                        <p className="text-[10px] text-neutral-400 leading-snug px-1">
                                            Zoom masuk (≥ 12) atau pilih Dapil/Kecamatan untuk melihat garis batas desa.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                        </div>

                        {/* SUDUT KIRI BAWAH: Legenda Warna Sentimen & 5 Dapil (Collapsible, Anti-Tabrakan dengan Filter) */}
                        <div
                            className="pointer-events-auto shrink-0"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            onDoubleClick={(e) => e.stopPropagation()}
                            onWheel={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                        >
                            {!legendOpen ? (
                                <button
                                    type="button"
                                    onClick={() => setLegendOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 shadow-lg text-[11px] font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                >
                                    <Layers className="w-3.5 h-3.5 text-orange-600" />
                                    <span>Legenda</span>
                                </button>
                            ) : (
                                <div className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 p-2.5 rounded-xl shadow-lg text-[11px] space-y-1.5 max-w-[220px]">
                                    <div className="flex items-center justify-between gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-1">
                                        <span className="font-bold text-neutral-900 dark:text-white uppercase tracking-wider text-[10px]">
                                            Sentimen Titik / Klaster
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => setLegendOpen(false)}
                                            title="Lipat Legenda"
                                            className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border border-white shrink-0"></span>
                                            <span className="text-[10px] text-neutral-700 dark:text-neutral-300 font-semibold">Pasti PKS</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 border border-white shrink-0"></span>
                                            <span className="text-[10px] text-neutral-700 dark:text-neutral-300 font-semibold">Potensial</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border border-white shrink-0"></span>
                                            <span className="text-[10px] text-neutral-700 dark:text-neutral-300 font-semibold">Ragu</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="w-2.5 h-2.5 rounded-full bg-red-500 border border-white shrink-0"></span>
                                            <span className="text-[10px] text-neutral-700 dark:text-neutral-300 font-semibold">Menolak</span>
                                        </div>
                                    </div>
                                    {showDapilBoundary && (
                                        <div className="pt-1 border-t border-neutral-200 dark:border-neutral-800 space-y-1">
                                            <span className="font-bold text-neutral-900 dark:text-white uppercase tracking-wider text-[10px] block">
                                                Garis Batas Dapil
                                            </span>
                                            <div className="grid grid-cols-2 gap-x-2 gap-y-1">
                                                {[1, 2, 3, 4, 5].map((num) => (
                                                    <div key={num} className="flex items-center gap-1.5">
                                                        <span
                                                            className="w-3.5 h-1.5 rounded-full shrink-0 ring-1 ring-white shadow-2xs"
                                                            style={{ backgroundColor: DAPIL_COLORS[num].stroke }}
                                                        />
                                                        <span className="text-[10px] font-bold text-neutral-700 dark:text-neutral-300">
                                                            Dapil {num}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* SUDUT KANAN ATAS: Tombol Aksi Peta (Pusatkan & Layar Penuh) + Detail Rumah Terpilih */}
                    <div
                        className="absolute top-3 right-3 z-20 flex flex-col items-end gap-2 max-w-[calc(100%-1.5rem)]"
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => e.stopPropagation()}
                        onDoubleClick={(e) => e.stopPropagation()}
                        onWheel={(e) => e.stopPropagation()}
                        onTouchStart={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center gap-1.5">
                            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 shadow-lg text-[11px] font-bold text-orange-700 dark:text-orange-300">
                                <Layers className="w-3.5 h-3.5 text-orange-600" />
                                {renderMode === 'cluster' ? 'Mode Klaster' : 'Mode Canvas'} &bull; Zoom {currentZoom}
                            </span>

                            <button
                                type="button"
                                onClick={handleFitAll}
                                title="Pusatkan Peta"
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 shadow-lg text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                            >
                                <Compass className="w-3.5 h-3.5 text-orange-600" />
                                <span className="hidden sm:inline">Pusatkan</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => setIsFullscreen((prev) => !prev)}
                                title={isFullscreen ? 'Keluar Layar Penuh (Esc)' : 'Perbesar Layar Penuh'}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-700 shadow-lg text-xs font-bold text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                            >
                                {isFullscreen ? (
                                    <>
                                        <Minimize2 className="w-3.5 h-3.5 text-orange-600" />
                                        <span className="hidden sm:inline">Perkecil</span>
                                    </>
                                ) : (
                                    <>
                                        <Maximize2 className="w-3.5 h-3.5 text-orange-600" />
                                        <span className="hidden sm:inline">Layar Penuh</span>
                                    </>
                                )}
                            </button>
                        </div>

                        {/* Kartu Detail Keluarga Terpilih */}
                        {selectedHousehold && (
                            <div className="bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border border-neutral-200 dark:border-neutral-800 p-3.5 rounded-2xl shadow-xl w-[260px] sm:w-[280px] text-xs space-y-2">
                                <div className="flex items-start justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-2">
                                    <div>
                                        <span className="text-[9px] font-extrabold text-orange-600 uppercase tracking-wider block">
                                            {selectedHousehold.kk_sementara}
                                        </span>
                                        <h4 className="font-bold text-neutral-900 dark:text-white text-sm">
                                            {selectedHousehold.kepala_keluarga_alias || 'Keluarga Binaan'}
                                        </h4>
                                        <p className="text-[10px] text-neutral-500">
                                            RT {selectedHousehold.rt || '-'} / RW {selectedHousehold.rw || '-'} &bull;{' '}
                                            {selectedHousehold.desa?.nama}, Kec. {selectedHousehold.desa?.parent?.nama}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedHousehold(null)}
                                        className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-1 cursor-pointer"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                </div>

                                <div>
                                    <span className="text-[10px] font-bold uppercase text-neutral-400 tracking-wider block mb-1">
                                        Anggota Keluarga ({selectedHousehold.pemilih?.length || 0} Jiwa):
                                    </span>
                                    <div className="space-y-1 max-h-40 overflow-y-auto">
                                        {selectedHousehold.pemilih?.map((pem) => {
                                            const pConf = STATUS_CONFIG[pem.status_dukungan] || STATUS_CONFIG.belum_terpetakan;
                                            return (
                                                <div
                                                    key={pem.id}
                                                    className="flex items-center justify-between text-[11px] py-1 border-b border-neutral-100 dark:border-neutral-800/60"
                                                >
                                                    <span className="font-medium text-neutral-900 dark:text-neutral-200 truncate pr-2">
                                                        {pem.nama}
                                                    </span>
                                                    <span
                                                        className={`px-2 py-0.5 rounded-full text-[9px] font-bold whitespace-nowrap ${pConf.textClass} bg-neutral-100 dark:bg-neutral-800 border ${pConf.borderClass}`}
                                                    >
                                                        {pConf.label}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
