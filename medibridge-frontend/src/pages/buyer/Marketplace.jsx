import React, { useEffect, useState } from 'react';
import api from '../../api/axios';

const Marketplace = () => {
  const [medicines, setMedicines] = useState([]);
  const [kits, setKits] = useState([]);
  const [deliveryOption, setDeliveryOption] = useState('courier');
  const [message, setMessage] = useState('');

  const loadCatalog = async () => {
    const { data } = await api.get('/inventory/catalog');
    setMedicines(data?.data?.medicines || []);
    setKits(data?.data?.kits || []);
  };

  useEffect(() => {
    loadCatalog();
  }, []);

  const buy = async (itemType, item) => {
    setMessage('');
    try {
      await api.post('/orders/initiate', {
        seller_id: item.seller_id,
        item_type: itemType,
        item_id: item.item_id,
        quantity: 1,
        delivery_option: deliveryOption,
        payment_status: 'paid',
      });
      setMessage(`Order placed for ${item.name}.`);
    } catch (err) {
      setMessage(err?.response?.data?.message || 'Unable to buy this item');
    }
  };

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Marketplace</h1>
        {message && <div className="p-3 rounded border bg-blue-50 text-blue-700">{message}</div>}
        <div className="max-w-xs">
          <label className="text-sm text-gray-600">Delivery option</label>
          <select className="input-field" value={deliveryOption} onChange={(e) => setDeliveryOption(e.target.value)}>
            <option value="courier">Courier</option>
            <option value="self_pickup">Self Pickup</option>
          </select>
        </div>

        <div className="bg-white rounded border p-4">
          <h2 className="font-semibold mb-3">Medicines</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {medicines.map((m) => (
              <div key={`m-${m.item_id}`} className="border rounded p-3">
                <p className="font-semibold">{m.name}</p>
                <p className="text-sm text-gray-600">Available: {m.available_quantity}</p>
                <p className="text-sm text-gray-600">Expiry: {m.expiry_date}</p>
                <button className="btn-primary mt-2" onClick={() => buy('medicine', m)}>Buy</button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded border p-4">
          <h2 className="font-semibold mb-3">Kits</h2>
          <div className="grid md:grid-cols-2 gap-3">
            {kits.map((k) => (
              <div key={`k-${k.item_id}`} className="border rounded p-3">
                <p className="font-semibold">{k.name}</p>
                <p className="text-sm text-gray-600">Available kits: {k.available_kits}</p>
                <button className="btn-primary mt-2" onClick={() => buy('kit', k)}>Buy</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Marketplace;
