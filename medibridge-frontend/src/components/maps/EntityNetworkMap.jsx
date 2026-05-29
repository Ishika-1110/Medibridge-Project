import React, { useEffect } from 'react';
import { ExternalLink, Mail, Navigation, Phone, Route } from 'lucide-react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const BAREILLY_CENTER = [28.3670, 79.4304];

const createIcon = (color, glyph, size = 20) =>
    new L.DivIcon({
        className: 'medibridge-map-marker',
        html: `<div style="background:${color};width:${size}px;height:${size}px;border-radius:9999px;border:3px solid white;box-shadow:0 10px 24px rgba(15,23,42,.18);display:flex;align-items:center;justify-content:center;color:white;font-size:10px;font-weight:800">${glyph}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });

const ICONS = {
    self: createIcon('#2563eb', 'ME', 24),
    buyer: createIcon('#3b82f6', 'B'),
    seller: createIcon('#16a34a', 'S'),
    ngo: createIcon('#7c3aed', 'N'),
    pharmacy: createIcon('#059669', 'P'),
    hospital: createIcon('#f97316', 'H'),
    clinic: createIcon('#dc2626', 'C'),
    'medical support center': createIcon('#0f766e', 'M'),
    selected: createIcon('#111827', 'GO', 24),
    pending: createIcon('#d97706', 'P'),
    under_review: createIcon('#0284c7', 'R'),
    rejected: createIcon('#e11d48', 'X'),
};

const statusClass = (status) => {
    if (status === 'verified') return 'text-emerald-700 bg-emerald-100';
    if (status === 'under_review') return 'text-sky-700 bg-sky-100';
    if (status === 'rejected') return 'text-rose-700 bg-rose-100';
    return 'text-amber-700 bg-amber-100';
};

const FitView = ({ currentEntity, entities, routePolyline, routeEndpoints }) => {
    const map = useMap();

    useEffect(() => {
        const points = [];
        if (currentEntity?.lat != null && currentEntity?.lng != null) points.push([Number(currentEntity.lat), Number(currentEntity.lng)]);
        entities.forEach((entity) => {
            if (entity?.lat != null && entity?.lng != null) points.push([Number(entity.lat), Number(entity.lng)]);
        });
        (routePolyline || []).forEach(([lat, lng]) => points.push([Number(lat), Number(lng)]));
        if (routeEndpoints?.source) points.push([Number(routeEndpoints.source.lat), Number(routeEndpoints.source.lng)]);
        if (routeEndpoints?.destination) points.push([Number(routeEndpoints.destination.lat), Number(routeEndpoints.destination.lng)]);

        if (points.length > 1) map.fitBounds(points, { padding: [40, 40] });
        else if (points.length === 1) map.setView(points[0], 12);
        else map.setView(BAREILLY_CENTER, 12);
    }, [currentEntity, entities, map, routePolyline, routeEndpoints]);

    return null;
};

const markerIcon = (entity, selectedId, sourceId, currentUserId, isAdmin) => {
    const category = entity.organization_category || entity.entity_type || entity.role;
    const status = entity.verification_status || entity.approval_status;
    if (entity.user_id === sourceId || entity.user_id === currentUserId) return ICONS.self;
    if (entity.user_id === selectedId) return ICONS.selected;
    if (isAdmin && status && status !== 'verified') return ICONS[status] || ICONS.pending;
    return ICONS[category] || ICONS[entity.role] || ICONS.seller;
};

const EntityNetworkMap = ({
    currentEntity,
    entities = [],
    selectedEntity,
    sourceEntity,
    onSelect,
    onRouteRequest,
    routeData,
    isAdmin = false,
}) => {
    const polyline = routeData?.polyline || [];
    const endpoints = routeData ? { source: routeData.source, destination: routeData.destination } : null;

    return (
        <div className="overflow-hidden rounded-[32px] border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Bareilly Live Network Map</p>
                    <p className="text-sm font-bold text-gray-900">Explore healthcare and support nodes around Bareilly with route and distance context.</p>
                </div>
                {routeData && (
                    <a
                        href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${routeData.source.lat}%2C${routeData.source.lng}%3B${routeData.destination.lat}%2C${routeData.destination.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700"
                    >
                        Open in OSM <ExternalLink size={12} />
                    </a>
                )}
            </div>

            <div className="h-[38rem]">
                <MapContainer center={BAREILLY_CENTER} zoom={12} scrollWheelZoom className="h-full w-full">
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <FitView currentEntity={currentEntity} entities={entities} routePolyline={polyline} routeEndpoints={endpoints} />

                    {(sourceEntity || currentEntity)?.lat != null && (sourceEntity || currentEntity)?.lng != null && (
                        <Marker position={[Number((sourceEntity || currentEntity).lat), Number((sourceEntity || currentEntity).lng)]} icon={ICONS.self}>
                            <Popup>
                                <div className="min-w-[230px] space-y-2">
                                    <p className="text-sm font-bold text-gray-900">{(sourceEntity || currentEntity).organization_name || (sourceEntity || currentEntity).name}</p>
                                    <p className="text-xs capitalize text-gray-500">{(sourceEntity || currentEntity).role} - {(sourceEntity || currentEntity).organization_category || (sourceEntity || currentEntity).entity_type}</p>
                                    <p className="text-xs text-gray-500">{(sourceEntity || currentEntity).address}, {(sourceEntity || currentEntity).locality || (sourceEntity || currentEntity).city}, {(sourceEntity || currentEntity).state}</p>
                                </div>
                            </Popup>
                            <Tooltip direction="top" offset={[0, -8]} opacity={1}>Source</Tooltip>
                        </Marker>
                    )}

                    {entities.map((entity) => (
                        <Marker
                            key={`${entity.user_id}-${entity.organization_category || entity.entity_type}`}
                            position={[Number(entity.lat), Number(entity.lng)]}
                            icon={markerIcon(entity, selectedEntity?.user_id, sourceEntity?.user_id, currentEntity?.user_id, isAdmin)}
                            eventHandlers={{ click: () => onSelect?.(entity) }}
                        >
                            <Popup minWidth={260}>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <div>
                                            <p className="text-sm font-bold text-gray-900">{entity.organization_name || entity.name}</p>
                                            <p className="text-xs text-gray-500 capitalize">{entity.role} - {entity.organization_category || entity.entity_type}</p>
                                        </div>
                                        <span className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-widest ${statusClass(entity.verification_status || entity.approval_status)}`}>
                                            {entity.verification_status || entity.approval_status}
                                        </span>
                                    </div>
                                    <div className="space-y-1 text-xs text-gray-500">
                                        <p>{entity.address}</p>
                                        <p>{entity.locality || entity.city}, {entity.state} {entity.pincode}</p>
                                        <p className="inline-flex items-center gap-1"><Phone size={12} /> {entity.contact_number || 'Contact unavailable'}</p>
                                        <p className="inline-flex items-center gap-1"><Mail size={12} /> {entity.email || 'Email unavailable'}</p>
                                        {entity.description && <p>{entity.description}</p>}
                                        {entity.distance_km != null && <p className="font-bold text-primary">{entity.distance_km} km away</p>}
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button type="button" onClick={() => onSelect?.(entity)} className="rounded-full border border-gray-200 px-3 py-1.5 text-[11px] font-bold text-gray-700">
                                            View Details
                                        </button>
                                        <button type="button" onClick={() => onRouteRequest?.(entity)} className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-white">
                                            <Navigation size={12} />
                                            Show Route
                                        </button>
                                    </div>
                                </div>
                            </Popup>
                        </Marker>
                    ))}

                    {polyline.length > 1 && <Polyline positions={polyline} pathOptions={{ color: '#2563eb', weight: 5, dashArray: '10 8' }} />}
                </MapContainer>
            </div>

            <div className="grid gap-4 border-t border-gray-100 bg-gray-50 px-5 py-4 md:grid-cols-3">
                <div className="rounded-[24px] bg-white p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Source</p>
                    <p className="mt-2 text-sm font-bold text-gray-900">{(sourceEntity || currentEntity)?.organization_name || (sourceEntity || currentEntity)?.name || 'Not selected'}</p>
                    <p className="text-xs text-gray-500">{(sourceEntity || currentEntity)?.locality || (sourceEntity || currentEntity)?.city}, {(sourceEntity || currentEntity)?.state}</p>
                </div>
                <div className="rounded-[24px] bg-white p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Destination</p>
                    <p className="mt-2 text-sm font-bold text-gray-900">{selectedEntity?.organization_name || selectedEntity?.name || 'Not selected'}</p>
                    <p className="text-xs text-gray-500">{selectedEntity ? `${selectedEntity.locality || selectedEntity.city}, ${selectedEntity.state}` : 'Choose a marker or card'}</p>
                </div>
                <div className="rounded-[24px] bg-white p-4">
                    <div className="inline-flex items-center gap-2">
                        <Route size={15} className="text-primary" />
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Route Summary</p>
                    </div>
                    <p className="mt-2 text-sm font-bold text-gray-900">
                        {routeData ? `${routeData.distance_km ?? 'N/A'} km - ${routeData.duration_minutes ?? 'N/A'} min` : 'No route selected'}
                    </p>
                    <p className="text-xs text-gray-500">{routeData ? `Mode: ${routeData.mode === 'road' ? 'Road route' : 'Straight-line fallback'}` : 'Select a support point to draw a route.'}</p>
                </div>
            </div>
        </div>
    );
};

export default EntityNetworkMap;
