import { Shipment } from '@/types';

export const initialShipments: Shipment[] = [
  {
    id: 'ship-1',
    orderId: 'order-sample-1',
    trackingNumber: 'TBC20260205001',
    carrier: 'TBC Delivery',
    status: 'in-transit',
    estimatedDelivery: '2026-02-08',
    shippedDate: '2026-02-05',
    destination: '123 Reader Lane, Springfield, IL',
    items: [
      {
        bookId: '1',
        bookTitle: 'The Midnight Library',
        bookCover: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
        quantity: 1,
        price: 1950,
      },
    ],
  },
  {
    id: 'ship-2',
    orderId: 'order-sample-2',
    trackingNumber: 'TBC20260203002',
    carrier: 'TBC Delivery',
    status: 'delivered',
    estimatedDelivery: '2026-02-06',
    shippedDate: '2026-02-03',
    deliveredDate: '2026-02-06',
    destination: '456 Bookworm Ave, Portland, OR',
    items: [
      {
        bookId: '2',
        bookTitle: 'Atomic Habits',
        bookCover: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400&h=600&fit=crop',
        quantity: 1,
        price: 2210,
      },
      {
        bookId: '7',
        bookTitle: 'The Psychology of Money',
        bookCover: 'https://images.unsplash.com/photo-1554244933-d876deb6b2ff?w=400&h=600&fit=crop',
        quantity: 1,
        price: 1885,
      },
    ],
  },
  {
    id: 'ship-3',
    orderId: 'order-sample-3',
    trackingNumber: 'TBC20260207003',
    carrier: 'TBC Delivery',
    status: 'processing',
    estimatedDelivery: '2026-02-12',
    destination: '789 Chapter St, Austin, TX',
    items: [
      {
        bookId: '3',
        bookTitle: 'Project Hail Mary',
        bookCover: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&h=600&fit=crop',
        quantity: 2,
        price: 2470,
      },
    ],
  },
];
