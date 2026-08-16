/**
 * Espejo exacto de los DTOs reales del backend (ver
 * backend/GrupoMerpes.Api/Dtos/Orders/*.cs, Stage 5).
 *
 * CreateOrderItemRequest SOLO tiene productId/quantity -a proposito no existen
 * unitPrice/subtotal/total aqui: el cliente nunca envia precios, el backend los
 * calcula siempre desde Product.Price en el momento de crear el pedido.
 */

export interface CreateOrderItemRequest {
  productId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  items: CreateOrderItemRequest[];
}

export interface OrderItemResponse {
  productId: string;
  productName: string;
  quantity: number;
  /** Snapshot historico (OrderItem.UnitPrice) - nunca el Product.Price actual. */
  unitPrice: number;
  /** Calculado por PostgreSQL (columna generada), nunca por el frontend. */
  subtotal: number;
}

export interface OrderResponse {
  id: string;
  status: string;
  createdAtUtc: string;
  total: number;
  items: OrderItemResponse[];
}
