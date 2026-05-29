import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Hub page: full medicine/kit flows live under Phase 2–3 routes
 * (all fields, admin queue, verification) — not the simplified /api/inventory stubs.
 */
const SellerInventory = () => {
  return (
    <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <div className="flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest mb-2">
            <Link to="/dashboard/seller" className="hover:text-primary-600">&larr; Seller dashboard</Link>
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Inventory &amp; listings</h1>
          <p className="text-gray-500 mt-2 font-medium">
            Add medicines and kits with full details (batch, category, MRP, sealed confirmation, etc.) and submit to the admin queue.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 flex flex-col space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Medicines</h2>
            <p className="text-sm text-gray-600">
              List individual medicines with generic name, batch, category, quantity, MRP, expiry, and policy confirmation.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/dashboard/seller/medicines/new" className="btn-primary">
                Add new listing
              </Link>
              <Link
                to="/dashboard/seller/medicines"
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-800 font-bold hover:bg-gray-50"
              >
                My listings
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 flex flex-col space-y-4">
            <h2 className="text-xl font-bold text-gray-900">Kits</h2>
            <p className="text-sm text-gray-600">
              Build kits from eligible approved medicines, set kit type, pricing, and quantities.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/dashboard/seller/kits/new" className="btn-primary">
                Create new kit
              </Link>
              <Link
                to="/dashboard/seller/kits"
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-800 font-bold hover:bg-gray-50"
              >
                My kits
              </Link>
            </div>
          </div>
        </div>

        <div className="bg-primary-50 border border-primary-200 rounded-xl p-6">
          <h3 className="font-bold text-primary-900">Deliveries</h3>
          <p className="text-sm text-primary-800 mt-1 mb-4">
            After orders are placed, manage dispatch and tracking here.
          </p>
          <Link to="/dashboard/seller/deliveries" className="text-primary-700 font-bold hover:underline">
            Go to deliveries &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SellerInventory;
