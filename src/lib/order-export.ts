import type { Order } from './db';
import { orderCode, type OrderStatus } from './orders';

export const STATUS_NAMES: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  cancelled: 'Cancelado',
};

const HEADERS = ['Pedido', 'Fecha', 'Estado', 'Cliente', 'Ciudad', 'Dirección', 'Notas', 'Producto', 'Color', 'Cantidad', 'Precio unidad', 'Subtotal', 'Total pedido'];

// Excel en Colombia separa columnas con punto y coma (la coma es el separador decimal)
const SEPARATOR = ';';
// Marca UTF-8 para que Excel muestre bien las tildes y la ñ
const BOM = '﻿';

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Bogota',
});

function cell(value: string | number): string {
  let text = String(value);
  // Un nombre como "=HYPERLINK(...)" escrito por un cliente no debe ejecutarse como fórmula al abrir el archivo
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  if (/[";\r\n]/.test(text)) text = `"${text.replace(/"/g, '""')}"`;
  return text;
}

// Una fila por producto del pedido, repitiendo los datos del pedido para poder filtrar y sumar en Excel
export function ordersToCsv(orders: Order[]): string {
  const rows = [HEADERS.map(cell).join(SEPARATOR)];
  for (const order of orders) {
    const orderCells = [
      orderCode(order.id),
      dateFormatter.format(new Date(order.createdAt)),
      STATUS_NAMES[order.status],
      order.customerName,
      order.city,
      order.address,
      order.notes,
    ];
    for (const line of order.items) {
      const lineCells = [line.title, line.color, line.qty, line.unitPrice, line.subtotal, order.total];
      rows.push([...orderCells, ...lineCells].map(cell).join(SEPARATOR));
    }
  }
  return BOM + rows.join('\r\n') + '\r\n';
}
