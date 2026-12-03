/**
 * Public entry of the API layer. Each resource lives in a kebab-case `<entity>.service.ts` file (`auth.service.ts`,
 * `sale.service.ts`): the entity name plus the `.service` role suffix, exporting `<Entity>Service`. The naming rule is
 * checked by __tests__/file-naming.test.ts.
 */
export { AuthService } from './auth.service';
export { DeliveryService } from './delivery.service';
export { LocationService } from './location.service';
export { PersonService } from './person.service';
export { ProductService } from './product.service';
export { PurchaseService } from './purchase.service';
export { REPORT_DOWNLOAD_FAILED_MESSAGE, ReportService } from './report.service';
export { SaleService } from './sale.service';
export { SupplierService } from './supplier.service';
export { ApiError, getErrorMessage, isCancelledError } from './api-error';
export { httpClient, registerSessionBridge, toApiError } from './http-client';
export { fetchAllPages } from './pagination';
