// The numbers on the admin pages. Only paid orders count as sales.
const monthKey = (date) => `${date.getFullYear()}-${date.getMonth()}`;

export const salesStats = (orders, now = new Date(), months = 6) => {
  const paid = orders.filter((order) => order.paymentStatus === 'paid');
  const total = paid.reduce((sum, order) => sum + Number(order.totalAmount), 0);
  const byMonth = Array.from({ length: months }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (months - 1 - index), 1);
    const inMonth = paid.filter((order) => monthKey(new Date(order.created_at)) === monthKey(date));
    return {
      name: date.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
      orders: inMonth.length,
      sales: inMonth.reduce((sum, order) => sum + Number(order.totalAmount), 0),
    };
  });
  const count = (field, value) => orders.filter((order) => order[field] === value).length;
  return {
    total,
    paidCount: paid.length,
    average: paid.length ? total / paid.length : 0,
    toPrepare: paid.filter((order) => ['pending', 'processing'].includes(order.orderStatus)).length,
    unpaid: orders.filter((order) => order.paymentStatus === 'pending' && order.orderStatus !== 'cancelled').length,
    byMonth,
    byStatus: ['pending', 'processing', 'shipped', 'delivered', 'cancelled'].map((status) => ({ status, count: count('orderStatus', status) })),
  };
};
