import React, { useMemo, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const INDIA_CENTER = [22.5937, 78.9629];

const sellerIcon = new L.DivIcon({
    className: 'medibridge-map-marker',
    html: '<div style="background:#10b981;width:18px;height:18px;border-radius:9999px;border:3px solid white;box-shadow:0 10px 20px rgba(16,185,129,.35)"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

const buyerIcon = new L.DivIcon({
    className: 'medibridge-map-marker',
    html: '<div style="background:#2563eb;width:18px;height:18px;border-radius:9999px;border:3px solid white;box-shadow:0 10px 20px rgba(37,99,235,.3)"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

const PlatformOverviewMap = ({ sellers = [], buyers = [], mode = 'both' }) => {
    const [active, setActive] = useState(null);

    const markers = useMemo(() => {
        const sellerMarkers = mode !== 'buyers'
            ? sellers.map((seller) => ({ ...seller, type: 'seller', id: `seller-${seller.seller_id}` }))
            : [];
        const buyerMarkers = mode !== 'sellers'
            ? buyers.map((buyer) => ({ ...buyer, type: 'buyer', id: `buyer-${buyer.buyer_id}` }))
            : [];
        return [...sellerMarkers, ...buyerMarkers];
    }, [buyers, mode, sellers]);

    return (
        <div className="overflow-hidden rounded-[32px] border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <div>
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400">OpenStreetMap Overview</p>
                    <p className="text-lg font-bold text-gray-900">Pharmacies, NGOs, and hospitals across the platform</p>
                </div>
                <div className="flex gap-2 text-xs font-bold">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">Sellers</span>
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-800">Buyers</span>
                </div>
            </div>

            <div className="grid md:grid-cols-[1.6fr_0.8fr]">
                <div className="h-[32rem]">
                    <MapContainer center={INDIA_CENTER} zoom={5} scrollWheelZoom className="h-full w-full">
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {markers.map((marker) => (
                            <Marker
                                key={marker.id}
                                position={[Number(marker.lat), Number(marker.lng)]}
                                icon={marker.type === 'seller' ? sellerIcon : buyerIcon}
                                eventHandlers={{ click: () => setActive(marker) }}
                            >
                                <Popup>
                                    <div className="space-y-2">
                                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${marker.type === 'seller' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                            {marker.type}
                                        </span>
                                        <p className="text-sm font-bold text-gray-900">{marker.seller_name || marker.buyer_name}</p>
                                        <p className="text-xs text-gray-500">{marker.city}, {marker.state}</p>
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </div>

                <div className="border-t border-gray-100 p-5 md:border-l md:border-t-0">
                    {active ? (
                        <div className="space-y-3">
                            <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${active.type === 'seller' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'}`}>
                                {active.type}
                            </span>
                            <div>
                                <p className="text-lg font-bold text-gray-900">{active.seller_name || active.buyer_name}</p>
                                <p className="text-sm text-gray-500">{active.city}, {active.state}</p>
                            </div>
                            <div className="grid grid-cols-2 gap-3 rounded-[24px] bg-gray-50 p-4 text-sm">
                                {active.type === 'seller' ? (
                                    <>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Entity</p>
                                            <p className="font-bold capitalize text-gray-900">{active.entity_type}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Trust</p>
                                            <p className="font-bold capitalize text-gray-900">{active.trust_level}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Medicines</p>
                                            <p className="font-bold text-gray-900">{active.total_medicines_active}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Kits</p>
                                            <p className="font-bold text-gray-900">{active.total_kits_active}</p>
                                        </div>
                                    </>
                                ) : (
                                    <>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Entity</p>
                                            <p className="font-bold capitalize text-gray-900">{active.entity_type}</p>
                                        </div>
                                        <div>
                                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Orders</p>
                                            <p className="font-bold text-gray-900">{active.total_orders}</p>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    ) : (
                        <p className="text-sm text-gray-500">Select a marker on the map to inspect that facility.</p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default PlatformOverviewMap;
