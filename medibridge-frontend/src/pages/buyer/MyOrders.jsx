import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';

const MyOrders = () => {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const run = async () => {
      const { data } = await api.get('/orders/my');
      setOrders(data?.data?.items || []);
    };
    run();
  }, []);

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">My Orders</h1>
        <div className="bg-white rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left">Order ID</th>
                <th className="p-3 text-left">Item</th>
                <th className="p-3 text-left">Qty</th>
                <th className="p-3 text-left">Payment</th>
                <th className="p-3 text-left">Delivery Status</th>
                <th className="p-3 text-left">Action</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t">
                  <td className="p-3">#{order.id}</td>
                  <td className="p-3">{order.item_name}</td>
                  <td className="p-3">{order.quantity}</td>
                  <td className="p-3">{order.payment_status}</td>
                  <td className="p-3">{order.delivery_status}</td>
                  <td className="p-3"><Link className="text-primary-600 font-semibold" to={`/orders/${order.id}`}>Track Order</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MyOrders;
