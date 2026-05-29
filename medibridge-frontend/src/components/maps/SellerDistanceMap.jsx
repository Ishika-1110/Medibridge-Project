import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Route } from 'lucide-react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { SellerMarkerInfo } from './SellerMapMarker';

const INDIA_CENTER = [20.5937, 78.9629];

const buyerIcon = new L.DivIcon({
    className: 'medibridge-map-marker',
    html: '<div style="background:#2563eb;width:18px;height:18px;border-radius:9999px;border:3px solid white;box-shadow:0 10px 20px rgba(37,99,235,.3)"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

const sellerIcon = new L.DivIcon({
    className: 'medibridge-map-marker',
    html: '<div style="background:#10b981;width:18px;height:18px;border-radius:9999px;border:3px solid white;box-shadow:0 10px 20px rgba(16,185,129,.35)"></div>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
});

const selectedSellerIcon = new L.DivIcon({
    className: 'medibridge-map-marker',
    html: '<div style="background:#047857;width:22px;height:22px;border-radius:9999px;border:3px solid white;box-shadow:0 10px 20px rgba(4,120,87,.35)"></div>',
    iconSize: [22, 22],
    iconAnchor: [11, 11],
});

const FitBounds = ({ buyerLocation, sellers }) => {
    const map = useMap();

    useEffect(() => {
        const points = [];
        if (buyerLocation?.lat != null && buyerLocation?.lng != null) {
            points.push([Number(buyerLocation.lat), Number(buyerLocation.lng)]);
        }
        sellers.forEach((seller) => {
            if (seller?.lat != null && seller?.lng != null) {
                points.push([Number(seller.lat), Number(seller.lng)]);
            }
        });
        if (points.length > 1) {
            map.fitBounds(points, { padding: [36, 36] });
        } else if (points.length === 1) {
            map.setView(points[0], 10);
        } else {
            map.setView(INDIA_CENTER, 5);
        }
    }, [buyerLocation, map, sellers]);

    return null;
};

const normalizeRoute = (coordinates) => (coordinates || []).map(([lng, lat]) => [lat, lng]);

const SellerDistanceMap = ({ sellers = [], buyerLocation = null, selectedSellerId = null, onSelectSeller = null, itemType = 'medicine', compact = false }) => {
    const [activeSellerId, setActiveSellerId] = useState(selectedSellerId || sellers[0]?.seller_id || null);
    const [routePath, setRoutePath] = useState([]);
    const [routeDistanceKm, setRouteDistanceKm] = useState(null);

    useEffect(() => {
        if (selectedSellerId != null) {
            setActiveSellerId(selectedSellerId);
        }
    }, [selectedSellerId]);

    const selectedSeller = useMemo(
        () => sellers.find((seller) => seller.seller_id === activeSellerId) || sellers[0] || null,
        [activeSellerId, sellers]
    );

    useEffect(() => {
        if (selectedSeller && onSelectSeller) {
            onSelectSeller(selectedSeller);
        }
    }, [selectedSeller?.seller_id]);

    useEffect(() => {
        const controller = new AbortController();

        const loadRoute = async () => {
            if (!buyerLocation?.lat || !buyerLocation?.lng || !selectedSeller?.lat || !selectedSeller?.lng) {
                setRoutePath([]);
                setRouteDistanceKm(selectedSeller?.distance_km ?? null);
                return;
            }

            try {
                const response = await fetch(
                    `https://router.project-osrm.org/route/v1/driving/${buyerLocation.lng},${buyerLocation.lat};${selectedSeller.lng},${selectedSeller.lat}?overview=full&geometries=geojson`,
                    { signal: controller.signal }
                );
                const payload = await response.json();
                const route = payload?.routes?.[0];
                if (!route) {
                    setRoutePath([]);
                    setRouteDistanceKm(selectedSeller?.distance_km ?? null);
                    return;
                }
                setRoutePath(normalizeRoute(route.geometry?.coordinates));
                setRouteDistanceKm(Number((route.distance / 1000).toFixed(1)));
            } catch (error) {
                if (error.name !== 'AbortError') {
                    setRoutePath([]);
                    setRouteDistanceKm(selectedSeller?.distance_km ?? null);
                }
            }
        };

        loadRoute();
        return () => controller.abort();
    }, [buyerLocation?.lat, buyerLocation?.lng, selectedSeller]);

    const mapHeight = compact ? 'h-64' : 'h-[26rem]';

    return (
        <div className="overflow-hidden rounded-[28px] border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3">
                <div>
                    <p className="text-xs font-black uppercase tracking-widest text-gray-400">OpenStreetMap Route</p>
                    <p className="text-sm font-bold text-gray-900">
                        {buyerLocation?.city && buyerLocation?.state ? `${buyerLocation.city}, ${buyerLocation.state}` : 'India overview'}
                    </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">Seller</span>
                    <span className="rounded-full bg-blue-100 px-3 py-1 text-blue-800">Buyer</span>
                    {selectedSeller && (
                        <a
                            href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${buyerLocation?.lat || INDIA_CENTER[0]}%2C${buyerLocation?.lng || INDIA_CENTER[1]}%3B${selectedSeller.lat}%2C${selectedSeller.lng}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-3 py-1 text-gray-700"
                        >
                            Open Route <ExternalLink size={12} />
                        </a>
                    )}
                </div>
            </div>

            <div className={mapHeight}>
                <MapContainer center={INDIA_CENTER} zoom={5} scrollWheelZoom className="h-full w-full">
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <FitBounds buyerLocation={buyerLocation} sellers={sellers} />

                    {buyerLocation?.lat != null && buyerLocation?.lng != null && (
                        <Marker position={[Number(buyerLocation.lat), Number(buyerLocation.lng)]} icon={buyerIcon}>
                            <Popup>
                                <div className="space-y-1">
                                    <p className="text-sm font-bold text-gray-900">Your location</p>
                                    <p className="text-xs text-gray-500">{buyerLocation.city}, {buyerLocation.state}</p>
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {sellers.map((seller) => (
                        <Marker
                            key={`${seller.seller_id}-${seller.item_id}`}
                            position={[Number(seller.lat), Number(seller.lng)]}
                            icon={selectedSeller?.seller_id === seller.seller_id ? selectedSellerIcon : sellerIcon}
                            eventHandlers={{ click: () => setActiveSellerId(seller.seller_id) }}
                        >
                            <Popup minWidth={220}>
                                <SellerMarkerInfo seller={seller} itemType={itemType} />
                            </Popup>
                        </Marker>
                    ))}

                    {routePath.length > 1 && (
                        <Polyline positions={routePath} pathOptions={{ color: '#2563eb', weight: 4, dashArray: '8 8' }} />
                    )}
                </MapContainer>
            </div>

            <div className="grid gap-4 border-t border-gray-100 px-4 py-4 md:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-[24px] bg-gray-50 p-4">
                    <div className="flex items-center gap-2">
                        <Route size={16} className="text-primary" />
                        <p className="text-sm font-bold text-gray-900">Nearby medicine route preview</p>
                    </div>
                    <p className="mt-2 text-sm text-gray-600">
                        {selectedSeller
                            ? `Showing directions to ${selectedSeller.seller_name}. Current drive estimate: ${routeDistanceKm ?? selectedSeller.distance_km ?? 'Unavailable'} km.`
                            : 'No seller selected yet.'}
                    </p>
                </div>
                <div className="rounded-[24px] border border-gray-100 p-4">
                    {selectedSeller ? <SellerMarkerInfo seller={{ ...selectedSeller, distance_km: routeDistanceKm ?? selectedSeller.distance_km }} itemType={itemType} /> : <p className="text-sm text-gray-500">No seller locations available.</p>}
                </div>
            </div>
        </div>
    );
};

export default SellerDistanceMap;
