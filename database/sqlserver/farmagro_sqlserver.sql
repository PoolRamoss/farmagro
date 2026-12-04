-- ============================================================
-- FARMAGRO -- SQL Server (transactional core)
--
-- Database : FARMAGRO_SA   |   Engine: SQL Server 2022
-- Tables   : UBIGEO, PURCHASES, PURCHASE_DETAILS, SALES,
--            SALE_DETAILS, DELIVERIES (50 sample rows each).
--
-- Design notes:
--  * Master data (people, suppliers, products, presentations and
--    batches) lives in MongoDB. Here it is referenced through the
--    mongo_id_* columns (VARCHAR(10), e.g. PER001, SUP001, PRD001,
--    PST001, LOT001) with no real foreign key: integrity is kept at
--    the application level.
--  * Financial rule: subtotal = SUM(quantity * unit_price),
--    discount = SUM(item_discount),
--    igv = ROUND((subtotal - discount) * 0.18, 2),
--    total = subtotal - discount + igv.
--  * voucher_type: INVOICE (customer with RUC, series F001) or
--    RECEIPT (DNI/CE, series B001).
--  * Every DELIVERED delivery has its actual_date.
--  * Sample data is fictitious. The script is destructive: it drops
--    and recreates FARMAGRO_SA.
-- ============================================================


USE master;
GO


IF EXISTS (SELECT name FROM sys.databases WHERE name = 'FARMAGRO_SA')
BEGIN
   ALTER DATABASE FARMAGRO_SA SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
   DROP DATABASE FARMAGRO_SA;
END
GO


CREATE DATABASE FARMAGRO_SA;
GO


USE FARMAGRO_SA;
GO


-- ============================================================
-- TABLES
-- ============================================================


-- Standalone catalog (official INEI data). No incoming FK from
-- Mongo: it is referenced by id_ubigeo (plain int) from the
-- address embedded in the user document in MongoDB.
CREATE TABLE UBIGEO (
   id_ubigeo   int          NOT NULL,
   departament varchar(150) NOT NULL,
   province    varchar(150) NOT NULL,
   district    varchar(150) NOT NULL,
   CONSTRAINT UBIGEO_pk PRIMARY KEY (id_ubigeo)
);


CREATE TABLE PURCHASES (
   id_purchase             int           NOT NULL IDENTITY(1,1),
   purchase_date           DATETIME      NOT NULL DEFAULT GETDATE(),
   invoice_number          varchar(50)   NOT NULL,
   expected_delivery_date  DATETIME      NULL,
   subtotal                decimal(10,2) NOT NULL,
   igv                     decimal(10,2) NOT NULL DEFAULT 0,
   total                   decimal(10,2) NOT NULL,
   status                  varchar(10)   NOT NULL DEFAULT 'PENDING',
   notes                   varchar(300)  NULL,
   mongo_id_supplier       VARCHAR(10)   NOT NULL,   -- ref. to MongoDB.suppliers._id
   mongo_id_user           VARCHAR(10)   NOT NULL,   -- ref. to MongoDB.person._id (who registers it)
   created_at              DATETIME      NOT NULL DEFAULT GETDATE(),
   updated_at              DATETIME      NULL,
   deleted_at              DATETIME      NULL,
   restored_at             DATETIME      NULL,
   CONSTRAINT PURCHASES_pk          PRIMARY KEY (id_purchase),
   CONSTRAINT PURCHASES_invoice_uq  UNIQUE (invoice_number),
   CONSTRAINT PURCHASES_status_ck   CHECK (status IN ('PAID','PENDING','CANCELLED')),
   CONSTRAINT PURCHASES_total_ck    CHECK (total > 0),
   CONSTRAINT PURCHASES_subtotal_ck CHECK (subtotal > 0),
   CONSTRAINT PURCHASES_igv_ck      CHECK (igv >= 0),
   CONSTRAINT PURCHASES_dates_ck    CHECK (
       expected_delivery_date IS NULL OR
       expected_delivery_date >= purchase_date
   )
);


CREATE TABLE PURCHASE_DETAILS (
   id_purchase_details      int           NOT NULL IDENTITY(1,1),
   quantity                 int           NOT NULL,
   unit_price               decimal(10,2) NOT NULL,
   subtotal                 decimal(10,2) NOT NULL,
   PURCHASES_id_purchase    int           NOT NULL,
   mongo_id_product         VARCHAR(10)   NOT NULL,  -- ref. to MongoDB.products._id
   mongo_id_presentation    VARCHAR(10)   NOT NULL,  -- ref. to the _id of the subdocument in products.presentations[]
   mongo_id_batch           VARCHAR(10)   NOT NULL,  -- ref. to the _id of the subdocument in presentations[].batches[]
   CONSTRAINT PURCHASE_DETAILS_pk    PRIMARY KEY (id_purchase_details),
   CONSTRAINT PD_quantity_ck         CHECK (quantity > 0),
   CONSTRAINT PD_unit_price_ck       CHECK (unit_price > 0),
   CONSTRAINT PD_subtotal_ck         CHECK (subtotal > 0)
);


CREATE TABLE SALES (
   id_sale               int           NOT NULL IDENTITY(1,1),
   sale_date             DATETIME      NOT NULL DEFAULT GETDATE(),
   invoice_number        varchar(50)   NOT NULL,
   voucher_type          varchar(10)   NOT NULL DEFAULT 'RECEIPT',  -- RECEIPT (customer with DNI/CE) or INVOICE (customer with RUC); decided by the backend based on the customer's doc_type in Mongo
   payment_method        varchar(15)   NOT NULL,  -- single payment method per sale
   subtotal              decimal(10,2) NOT NULL,
   discount              decimal(10,2) NOT NULL DEFAULT 0,
   igv                   decimal(10,2) NOT NULL DEFAULT 0,
   total                 decimal(10,2) NOT NULL,
   status                varchar(10)   NOT NULL DEFAULT 'PENDING',
   notes                 varchar(200)  NULL,
   sales_channel         varchar(20)   NOT NULL,
   mongo_id_customer     VARCHAR(10)   NOT NULL,  -- ref. to MongoDB.person._id (role CLIENT) -- replaces CUSTOMERS_id_customer
   mongo_id_user         VARCHAR(10)   NOT NULL,  -- ref. to MongoDB.person._id (salesperson)
   created_at            DATETIME      NOT NULL DEFAULT GETDATE(),
   updated_at            DATETIME      NULL,
   deleted_at            DATETIME      NULL,
   restored_at           DATETIME      NULL,
   CONSTRAINT SALES_pk           PRIMARY KEY (id_sale),
   CONSTRAINT SALES_invoice_uq   UNIQUE (invoice_number),
   CONSTRAINT SALES_status_ck    CHECK (status IN ('PAID','PENDING','CANCELLED')),
   CONSTRAINT SALES_voucher_ck   CHECK (voucher_type IN ('RECEIPT','INVOICE')),
   CONSTRAINT SALES_paymethod_ck CHECK (payment_method IN ('Cash','Transfer','Yape','Plin')),
   CONSTRAINT SALES_channel_ck   CHECK (sales_channel IN ('Store','WhatsApp','Web','Phone','Other')),
   CONSTRAINT SALES_total_ck     CHECK (total > 0),
   CONSTRAINT SALES_subtotal_ck  CHECK (subtotal > 0),
   CONSTRAINT SALES_discount_ck  CHECK (discount >= 0 AND discount <= subtotal),
   CONSTRAINT SALES_igv_ck       CHECK (igv >= 0)
);


CREATE TABLE SALE_DETAILS (
   id_sale_detail         int           NOT NULL IDENTITY(1,1),
   quantity               int           NOT NULL,
   unit_price             decimal(10,2) NOT NULL,
   item_discount          decimal(10,2) NOT NULL DEFAULT 0,
   -- subtotal REMOVED: it is 100% derivable (quantity*unit_price - item_discount).
   -- The backend calculates it on the fly; it is not persisted to avoid desynchronization.
   SALES_id_sale          int           NOT NULL,
   mongo_id_product       VARCHAR(10)   NOT NULL,  -- ref. to MongoDB.products._id
   mongo_id_presentation  VARCHAR(10)   NOT NULL,  -- ref. to the _id of the subdocument in products.presentations[]
   mongo_id_batch         VARCHAR(10)   NOT NULL,  -- ref. to the _id of the subdocument in presentations[].batches[] (FEFO mandatory)
   CONSTRAINT SALE_DETAILS_pk     PRIMARY KEY (id_sale_detail),
   CONSTRAINT SD_quantity_ck      CHECK (quantity > 0),
   CONSTRAINT SD_unit_price_ck    CHECK (unit_price > 0),
   CONSTRAINT SD_item_discount_ck CHECK (item_discount >= 0)
);


CREATE TABLE DELIVERIES (
   id_delivery       int          NOT NULL IDENTITY(1,1),
   delivery_type     varchar(20)  NOT NULL,
   reference         varchar(150) NOT NULL,
   delivery_address  varchar(400) NULL,      -- ONLY the unstructured detail (street/reference); the geographic part goes in UBIGEO_id_ubigeo
   UBIGEO_id_ubigeo  int          NOT NULL,  -- REAL FK: both tables live in SQL Server. NOT always = the customer's ubigeo (e.g. delivery_type='Pickup' uses the store's ubigeo)
   scheduled_date    DATETIME     NOT NULL,
   actual_date       DATETIME     NULL,
   status            varchar(10)  NOT NULL DEFAULT 'PENDING',
   notes             varchar(250) NULL,
   SALES_id_sale     int          NOT NULL,
   -- mongo_id_user (delivery person) REMOVED: it is not data that belongs to the delivery.
   -- If the business ever needs "who delivers", it is resolved via
   -- SALES.mongo_id_user, without duplicating the reference here.
   created_at        DATETIME     NOT NULL DEFAULT GETDATE(),
   updated_at        DATETIME     NULL,
   deleted_at        DATETIME     NULL,
   restored_at       DATETIME     NULL,
   CONSTRAINT DELIVERIES_pk        PRIMARY KEY (id_delivery),
   CONSTRAINT DELIVERIES_status_ck CHECK (status IN ('DELIVERED','PENDING','ON_THE_WAY','CANCELLED')),
   CONSTRAINT DELIVERIES_type_ck   CHECK (delivery_type IN ('Delivery','Pickup','Courier')),
   -- Early deliveries are allowed; a DELIVERED row must record when it happened.
   CONSTRAINT DELIVERIES_date_ck   CHECK (status <> 'DELIVERED' OR actual_date IS NOT NULL)
);
GO


-- ============================================================
-- RELATIONSHIPS (FOREIGN KEYS)
-- Only between tables that still live in SQL Server.
-- ============================================================


ALTER TABLE PURCHASE_DETAILS
   ADD CONSTRAINT FK_PD_PURCHASES
   FOREIGN KEY (PURCHASES_id_purchase) REFERENCES PURCHASES(id_purchase);


ALTER TABLE SALE_DETAILS
   ADD CONSTRAINT FK_SD_SALES
   FOREIGN KEY (SALES_id_sale) REFERENCES SALES(id_sale);


ALTER TABLE DELIVERIES
   ADD CONSTRAINT FK_DELIVERIES_SALES
   FOREIGN KEY (SALES_id_sale) REFERENCES SALES(id_sale);


ALTER TABLE DELIVERIES
   ADD CONSTRAINT FK_DELIVERIES_UBIGEO
   FOREIGN KEY (UBIGEO_id_ubigeo) REFERENCES UBIGEO(id_ubigeo);
GO


-- ============================================================
-- NONCLUSTERED INDEXES
-- ============================================================
CREATE NONCLUSTERED INDEX IX_SALES_status     ON SALES(status, sale_date);
CREATE NONCLUSTERED INDEX IX_DEL_status       ON DELIVERIES(status, scheduled_date);
CREATE NONCLUSTERED INDEX IX_DEL_ubigeo       ON DELIVERIES(UBIGEO_id_ubigeo);
-- Indexes on the columns that reference MongoDB, for
-- application-level joins (lookup by _id)
CREATE NONCLUSTERED INDEX IX_SALES_mongo_cust ON SALES(mongo_id_customer);
CREATE NONCLUSTERED INDEX IX_PUR_mongo_supp   ON PURCHASES(mongo_id_supplier);
CREATE NONCLUSTERED INDEX IX_PD_mongo_pres    ON PURCHASE_DETAILS(mongo_id_presentation);
CREATE NONCLUSTERED INDEX IX_SD_mongo_pres    ON SALE_DETAILS(mongo_id_presentation);
GO


-- ============================================================
-- TEST DATA
-- The mongo_id_* values are now the custom, short _id values
-- used by MongoDB (no longer the 24-character ObjectId):
--   PERxxx -> MongoDB.person._id (staff or customer, same doc)
--   PRDxxx -> MongoDB.products._id
--   PSTxxx -> _id of the subdocument products.presentations[]
--   LOTxxx -> _id of the subdocument presentations[].batches[]
--   SUPxxx -> MongoDB.suppliers._id
-- They must match EXACTLY the _id values used in the Mongo seed.
-- ============================================================


INSERT INTO UBIGEO(id_ubigeo, departament, province, district) VALUES
( 1, 'Lima',        'Cañete',       'Mala'),
( 2, 'Lima',        'Cañete',       'San Vicente de Cañete'),
( 3, 'Lima',        'Cañete',       'Imperial'),
( 4, 'Lima',        'Cañete',       'Nuevo Imperial'),
( 5, 'Lima',        'Cañete',       'Quilmaná'),
( 6, 'Lima',        'Cañete',       'Cerro Azul'),
( 7, 'Lima',        'Cañete',       'Chilca'),
( 8, 'Lima',        'Cañete',       'Asia'),
( 9, 'Lima',        'Cañete',       'Calango'),
(10, 'Lima',        'Cañete',       'Coayllo'),
(11, 'Lima',        'Cañete',       'Lunahuaná'),
(12, 'Lima',        'Cañete',       'Pacarán'),
(13, 'Lima',        'Cañete',       'San Antonio'),
(14, 'Lima',        'Cañete',       'San Luis'),
(15, 'Lima',        'Cañete',       'Santa Cruz de Flores'),
(16, 'Lima',        'Cañete',       'Zúñiga'),
(17, 'Lima',         'Lima',        'Lurín'),
(18, 'Lima',         'Lima',        'Pachacámac'),
(19, 'Lima',         'Lima',        'Villa El Salvador'),
(20, 'Lima',         'Lima',        'Villa María del Triunfo'),
(21, 'Lima',         'Lima',        'San Juan de Miraflores'),
(22, 'Lima',         'Lima',        'Punta Hermosa'),
(23, 'Lima',         'Lima',        'Punta Negra'),
(24, 'Lima',         'Lima',        'San Bartolo'),
(25, 'Lima',         'Lima',        'Santa María del Mar'),
(26, 'Lima',         'Lima',        'Chorrillos'),
(27, 'Lima',         'Lima',        'Barranco'),
(28, 'Lima',         'Lima',        'Miraflores'),
(29, 'Lima',         'Lima',        'San Isidro'),
(30, 'Lima',         'Lima',        'San Borja'),
(31, 'Lima',         'Lima',        'La Molina'),
(32, 'Lima',         'Lima',        'Santiago de Surco'),
(33, 'Lima',         'Lima',        'Surquillo'),
(34, 'Lima',         'Lima',        'Jesús María'),
(35, 'Lima',         'Lima',        'Lince'),
(36, 'Lima',         'Lima',        'San Miguel'),
(37, 'Lima',         'Lima',        'Pueblo Libre'),
(38, 'Lima',         'Lima',        'Breña'),
(39, 'Lima',         'Lima',        'Lima'),
(40, 'Lima',         'Lima',        'Rímac'),
(41, 'Lima',         'Lima',        'Independencia'),
(42, 'Lima',         'Lima',        'Los Olivos'),
(43, 'Lima',         'Lima',        'San Martín de Porres'),
(44, 'Lima',         'Lima',        'Comas'),
(45, 'Lima',         'Lima',        'Carabayllo'),
(46, 'Lima',         'Lima',        'Ancón'),
(47, 'Lima',         'Lima',        'Santa Rosa'),
(48, 'Lima',         'Lima',        'Puente Piedra'),
(49, 'Lima',         'Lima',        'Ate'),
(50, 'Lima',         'Lima',        'Lurigancho-Chosica');


-- PURCHASES (50) -- mongo_id_user: ALMAC/ADMIN staff
INSERT INTO PURCHASES(invoice_number, expected_delivery_date, subtotal, igv, total, status, notes, mongo_id_supplier, mongo_id_user) VALUES
('F001-0234', DATEADD(day,  7, GETDATE()),  2850.00,  513.00, 3363.00, 'PAID',    'Summer campaign restock',       'SUP001', 'PER004'),
('F002-0189', DATEADD(day,  5, GETDATE()),  1530.00,  275.40, 1805.40, 'PAID',    'Insecticide campaign',          'SUP002', 'PER004'),
('F003-0412', DATEADD(day,  3, GETDATE()),  6200.00, 1116.00, 7316.00, 'PAID',    'Highland fertilizer sacks',     'SUP003', 'PER001'),
('F004-0067', DATEADD(day,  7, GETDATE()),  1400.00,  252.00, 1652.00, 'PAID',    'Fungicide stock',               'SUP004', 'PER004'),
('F001-0301', DATEADD(day, 10, GETDATE()),  5700.00, 1026.00, 6726.00, 'PENDING', 'Potato campaign order',         'SUP001', 'PER001'),
('F006-0088', DATEADD(day,  6, GETDATE()),  3375.00,  607.50, 3982.50, 'PAID',    'Abamectin for grape campaign',  'SUP006', 'PER021'),
('F007-0044', DATEADD(day,  8, GETDATE()),  8400.00, 1512.00, 9912.00, 'PAID',    'Nematicide for asparagus',      'SUP007', 'PER004'),
('F008-0033', DATEADD(day,  4, GETDATE()),  2880.00,  518.40, 3398.40, 'PENDING', 'High-season biostimulant',      'SUP008', 'PER021'),
('F009-0021', DATEADD(day, 12, GETDATE()),  2400.00,  432.00, 2832.00, 'PAID',    'Rodenticide for potato fields', 'SUP009', 'PER001'),
('F010-0015', DATEADD(day,  5, GETDATE()),  6840.00, 1231.20, 8071.20, 'PENDING', 'Zinc corrector for corn campaign', 'SUP010', 'PER021');


-- PURCHASE_DETAILS (50) -- reference product + presentation + batch embedded in Mongo
INSERT INTO PURCHASE_DETAILS(quantity, unit_price, subtotal, PURCHASES_id_purchase, mongo_id_product, mongo_id_presentation, mongo_id_batch) VALUES
(100,  28.50, 2850.00, 1,  'PRD001', 'PST001', 'LOT001'),
( 85,  18.00, 1530.00, 2,  'PRD002', 'PST002', 'LOT002'),
(100,  62.00, 6200.00, 3,  'PRD003', 'PST003', 'LOT003'),
(100,  14.00, 1400.00, 4,  'PRD004', 'PST004', 'LOT004'),
( 60,  95.00, 5700.00, 5,  'PRD005', 'PST005', 'LOT005'),
( 75,  45.00, 3375.00, 6,  'PRD006', 'PST006', 'LOT006'),
( 40, 210.00, 8400.00, 7,  'PRD007', 'PST007', 'LOT007'),
( 90,  32.00, 2880.00, 8,  'PRD008', 'PST008', 'LOT008'),
(300,   8.00, 2400.00, 9,  'PRD009', 'PST009', 'LOT009'),
(180,  38.00, 6840.00, 10, 'PRD010', 'PST010', 'LOT010');


INSERT INTO PURCHASES(invoice_number, expected_delivery_date, subtotal, igv, total, status, notes, mongo_id_supplier, mongo_id_user, updated_at, deleted_at, restored_at) VALUES
('F011-06001', DATEADD(day, 2, GETDATE()), 855.00, 153.90, 1008.90, 'PAID', 'Restock campaign 11', 'SUP011', 'PER004', NULL, NULL, NULL),
('F012-06002', DATEADD(day, 3, GETDATE()), 720.00, 129.60, 849.60, 'PAID', 'Restock campaign 12', 'SUP012', 'PER021', NULL, NULL, NULL),
('F013-06003', DATEADD(day, 4, GETDATE()), 3100.00, 558.00, 3658.00, 'PAID', 'Restock campaign 13', 'SUP013', 'PER001', NULL, NULL, NULL),
('F014-06004', DATEADD(day, 5, GETDATE()), 840.00, 151.20, 991.20, 'PAID', 'Restock campaign 14', 'SUP014', 'PER004', NULL, NULL, NULL),
('F015-06005', DATEADD(day, 6, GETDATE()), 6650.00, 1197.00, 7847.00, 'PAID', 'Restock campaign 15', 'SUP015', 'PER021', NULL, NULL, NULL),
('F016-06006', DATEADD(day, 7, GETDATE()), 3600.00, 648.00, 4248.00, 'PAID', 'Restock campaign 16', 'SUP016', 'PER004', NULL, NULL, NULL),
('F017-06007', DATEADD(day, 8, GETDATE()), 18900.00, 3402.00, 22302.00, 'PAID', 'Restock campaign 17', 'SUP017', 'PER021', NULL, NULL, NULL),
('F018-06008', DATEADD(day, 9, GETDATE()), 320.00, 57.60, 377.60, 'PAID', 'Restock campaign 18', 'SUP018', 'PER001', DATEADD(day, -1, GETDATE()), NULL, NULL),
('F019-06009', DATEADD(day, 10, GETDATE()), 160.00, 28.80, 188.80, 'PAID', 'Restock campaign 19', 'SUP019', 'PER004', NULL, NULL, NULL),
('F020-06010', DATEADD(day, 11, GETDATE()), 1140.00, 205.20, 1345.20, 'PAID', 'Restock campaign 20', 'SUP020', 'PER021', NULL, NULL, NULL),
('F021-06011', DATEADD(day, 12, GETDATE()), 1140.00, 205.20, 1345.20, 'PAID', 'Restock campaign 21', 'SUP021', 'PER004', NULL, NULL, NULL),
('F022-06012', DATEADD(day, 2, GETDATE()), 900.00, 162.00, 1062.00, 'PAID', 'Restock campaign 22', 'SUP022', 'PER021', NULL, NULL, NULL),
('F023-06013', DATEADD(day, 3, GETDATE()), 3720.00, 669.60, 4389.60, 'PAID', 'Restock campaign 23', 'SUP023', 'PER001', DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE())),
('F024-06014', DATEADD(day, 4, GETDATE()), 980.00, 176.40, 1156.40, 'PAID', 'Restock campaign 24', 'SUP024', 'PER004', NULL, NULL, NULL),
('F025-06015', DATEADD(day, 5, GETDATE()), 7600.00, 1368.00, 8968.00, 'PAID', 'Restock campaign 25', 'SUP025', 'PER021', NULL, NULL, NULL),
('F026-06016', DATEADD(day, 6, GETDATE()), 4050.00, 729.00, 4779.00, 'PAID', 'Restock campaign 26', 'SUP026', 'PER004', NULL, NULL, NULL),
('F027-06017', DATEADD(day, 7, GETDATE()), 2100.00, 378.00, 2478.00, 'PAID', 'Restock campaign 27', 'SUP027', 'PER021', NULL, NULL, NULL),
('F028-06018', DATEADD(day, 8, GETDATE()), 640.00, 115.20, 755.20, 'PAID', 'Restock campaign 28', 'SUP028', 'PER001', NULL, NULL, NULL),
('F029-06019', DATEADD(day, 9, GETDATE()), 240.00, 43.20, 283.20, 'PAID', 'Restock campaign 29', 'SUP029', 'PER004', DATEADD(day, -1, GETDATE()), NULL, NULL),
('F030-06020', DATEADD(day, 10, GETDATE()), 1520.00, 273.60, 1793.60, 'PAID', 'Restock campaign 30', 'SUP030', 'PER021', NULL, NULL, NULL),
('F031-06021', DATEADD(day, 11, GETDATE()), 1425.00, 256.50, 1681.50, 'PENDING', 'Restock campaign 31', 'SUP031', 'PER004', NULL, NULL, NULL),
('F032-06022', DATEADD(day, 12, GETDATE()), 1080.00, 194.40, 1274.40, 'PENDING', 'Restock campaign 32', 'SUP032', 'PER021', NULL, NULL, NULL),
('F033-06023', DATEADD(day, 2, GETDATE()), 4340.00, 781.20, 5121.20, 'PENDING', 'Restock campaign 33', 'SUP033', 'PER001', NULL, NULL, NULL),
('F034-06024', DATEADD(day, 3, GETDATE()), 1120.00, 201.60, 1321.60, 'PENDING', 'Restock campaign 34', 'SUP034', 'PER004', NULL, NULL, NULL),
('F035-06025', DATEADD(day, 4, GETDATE()), 8550.00, 1539.00, 10089.00, 'PENDING', 'Restock campaign 35', 'SUP035', 'PER021', DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE())),
('F036-06026', DATEADD(day, 5, GETDATE()), 450.00, 81.00, 531.00, 'PENDING', 'Restock campaign 36', 'SUP036', 'PER004', NULL, NULL, NULL),
('F037-06027', DATEADD(day, 6, GETDATE()), 4200.00, 756.00, 4956.00, 'PENDING', 'Restock campaign 37', 'SUP037', 'PER021', NULL, NULL, NULL),
('F038-06028', DATEADD(day, 7, GETDATE()), 960.00, 172.80, 1132.80, 'PENDING', 'Restock campaign 38', 'SUP038', 'PER001', NULL, NULL, NULL),
('F039-06029', DATEADD(day, 8, GETDATE()), 320.00, 57.60, 377.60, 'PENDING', 'Restock campaign 39', 'SUP039', 'PER004', NULL, NULL, NULL),
('F040-06030', DATEADD(day, 9, GETDATE()), 1900.00, 342.00, 2242.00, 'PENDING', 'Restock campaign 40', 'SUP040', 'PER021', DATEADD(day, -1, GETDATE()), NULL, NULL),
('F041-06031', DATEADD(day, 10, GETDATE()), 1710.00, 307.80, 2017.80, 'CANCELLED', 'Restock campaign 41', 'SUP041', 'PER004', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F042-06032', DATEADD(day, 11, GETDATE()), 1260.00, 226.80, 1486.80, 'CANCELLED', 'Restock campaign 42', 'SUP042', 'PER021', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F043-06033', DATEADD(day, 12, GETDATE()), 4960.00, 892.80, 5852.80, 'CANCELLED', 'Restock campaign 43', 'SUP043', 'PER001', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F044-06034', DATEADD(day, 2, GETDATE()), 1260.00, 226.80, 1486.80, 'CANCELLED', 'Restock campaign 44', 'SUP044', 'PER004', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F045-06035', DATEADD(day, 3, GETDATE()), 950.00, 171.00, 1121.00, 'CANCELLED', 'Restock campaign 45', 'SUP045', 'PER021', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F046-06036', DATEADD(day, 4, GETDATE()), 900.00, 162.00, 1062.00, 'CANCELLED', 'Restock campaign 46', 'SUP046', 'PER004', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE())),
('F047-06037', DATEADD(day, 5, GETDATE()), 6300.00, 1134.00, 7434.00, 'CANCELLED', 'Restock campaign 47', 'SUP047', 'PER021', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F048-06038', DATEADD(day, 6, GETDATE()), 1280.00, 230.40, 1510.40, 'CANCELLED', 'Restock campaign 48', 'SUP048', 'PER001', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F049-06039', DATEADD(day, 7, GETDATE()), 400.00, 72.00, 472.00, 'CANCELLED', 'Restock campaign 49', 'SUP049', 'PER004', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F050-06040', DATEADD(day, 8, GETDATE()), 2280.00, 410.40, 2690.40, 'CANCELLED', 'Restock campaign 50', 'SUP050', 'PER021', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL);


INSERT INTO PURCHASE_DETAILS(quantity, unit_price, subtotal, PURCHASES_id_purchase, mongo_id_product, mongo_id_presentation, mongo_id_batch) VALUES
(30, 28.50, 855.00, 11, 'PRD011', 'PST011', 'LOT011'),
(40, 18.00, 720.00, 12, 'PRD012', 'PST012', 'LOT012'),
(50, 62.00, 3100.00, 13, 'PRD013', 'PST013', 'LOT013'),
(60, 14.00, 840.00, 14, 'PRD014', 'PST014', 'LOT014'),
(70, 95.00, 6650.00, 15, 'PRD015', 'PST015', 'LOT015'),
(80, 45.00, 3600.00, 16, 'PRD016', 'PST016', 'LOT016'),
(90, 210.00, 18900.00, 17, 'PRD017', 'PST017', 'LOT017'),
(10, 32.00, 320.00, 18, 'PRD018', 'PST018', 'LOT018'),
(20, 8.00, 160.00, 19, 'PRD019', 'PST019', 'LOT019'),
(30, 38.00, 1140.00, 20, 'PRD020', 'PST020', 'LOT020'),
(40, 28.50, 1140.00, 21, 'PRD021', 'PST021', 'LOT021'),
(50, 18.00, 900.00, 22, 'PRD022', 'PST022', 'LOT022'),
(60, 62.00, 3720.00, 23, 'PRD023', 'PST023', 'LOT023'),
(70, 14.00, 980.00, 24, 'PRD024', 'PST024', 'LOT024'),
(80, 95.00, 7600.00, 25, 'PRD025', 'PST025', 'LOT025'),
(90, 45.00, 4050.00, 26, 'PRD026', 'PST026', 'LOT026'),
(10, 210.00, 2100.00, 27, 'PRD027', 'PST027', 'LOT027'),
(20, 32.00, 640.00, 28, 'PRD028', 'PST028', 'LOT028'),
(30, 8.00, 240.00, 29, 'PRD029', 'PST029', 'LOT029'),
(40, 38.00, 1520.00, 30, 'PRD030', 'PST030', 'LOT030'),
(50, 28.50, 1425.00, 31, 'PRD031', 'PST031', 'LOT031'),
(60, 18.00, 1080.00, 32, 'PRD032', 'PST032', 'LOT032'),
(70, 62.00, 4340.00, 33, 'PRD033', 'PST033', 'LOT033'),
(80, 14.00, 1120.00, 34, 'PRD034', 'PST034', 'LOT034'),
(90, 95.00, 8550.00, 35, 'PRD035', 'PST035', 'LOT035'),
(10, 45.00, 450.00, 36, 'PRD036', 'PST036', 'LOT036'),
(20, 210.00, 4200.00, 37, 'PRD037', 'PST037', 'LOT037'),
(30, 32.00, 960.00, 38, 'PRD038', 'PST038', 'LOT038'),
(40, 8.00, 320.00, 39, 'PRD039', 'PST039', 'LOT039'),
(50, 38.00, 1900.00, 40, 'PRD040', 'PST040', 'LOT040'),
(60, 28.50, 1710.00, 41, 'PRD041', 'PST041', 'LOT041'),
(70, 18.00, 1260.00, 42, 'PRD042', 'PST042', 'LOT042'),
(80, 62.00, 4960.00, 43, 'PRD043', 'PST043', 'LOT043'),
(90, 14.00, 1260.00, 44, 'PRD044', 'PST044', 'LOT044'),
(10, 95.00, 950.00, 45, 'PRD045', 'PST045', 'LOT045'),
(20, 45.00, 900.00, 46, 'PRD046', 'PST046', 'LOT046'),
(30, 210.00, 6300.00, 47, 'PRD047', 'PST047', 'LOT047'),
(40, 32.00, 1280.00, 48, 'PRD048', 'PST048', 'LOT048'),
(50, 8.00, 400.00, 49, 'PRD049', 'PST049', 'LOT049'),
(60, 38.00, 2280.00, 50, 'PRD050', 'PST050', 'LOT050');


-- SALES (50) -- mongo_id_customer: users with role CLIENT
INSERT INTO SALES(invoice_number, voucher_type, payment_method, subtotal, discount, igv, total, status, notes, sales_channel, mongo_id_customer, mongo_id_user) VALUES
('B001-0521', 'RECEIPT', 'Cash',     380.00,   0.00,  68.40,  448.40, 'PAID',    'Potato campaign',            'Store',    'PER006', 'PER002'),
('F001-0522', 'INVOICE', 'Transfer', 1700.00,  85.00, 290.70, 1905.70, 'PAID',    'Order via WhatsApp',         'WhatsApp', 'PER008', 'PER002'),
('B001-0523', 'RECEIPT', 'Yape',     250.00,   0.00,  45.00,  295.00, 'PAID',    'Crop fertilizer',            'Store',    'PER007', 'PER003'),
('B001-0524', 'RECEIPT', 'Plin',     520.00,  26.00,  88.92,  582.92, 'PAID',    'Frequent customer',          'WhatsApp', 'PER009', 'PER002'),
('F001-0525', 'INVOICE', 'Cash',     1700.00,   0.00, 306.00, 2006.00, 'PENDING', 'Large farm order',           'Store',    'PER010', 'PER003'),
('B001-0526', 'RECEIPT', 'Transfer', 620.00,   0.00, 111.60,  731.60, 'PAID',    'Acaricide sale, Cusco vineyard', 'Web',    'PER011', 'PER019'),
('B001-0527', 'RECEIPT', 'Cash',     1120.00,  56.00, 191.52, 1255.52, 'PAID',    'Asparagus nematicide, Piura', 'Phone',   'PER012', 'PER019'),
('F001-0528', 'INVOICE', 'Yape',     450.00,   0.00,  81.00,  531.00, 'PAID',    'Biostimulant, Chiclayo',     'Web',      'PER013', 'PER020'),
('B001-0529', 'RECEIPT', 'Transfer', 1800.00,  90.00, 307.80, 2017.80, 'PAID',    'Rodenticide, Ancash farm',   'WhatsApp', 'PER014', 'PER020'),
('B001-0530', 'RECEIPT', 'Cash',     825.00,   0.00, 148.50,  973.50, 'PENDING', 'Zinc corrector, Puno',       'Store',    'PER015', 'PER019');


INSERT INTO SALES(invoice_number, voucher_type, payment_method, subtotal, discount, igv, total, status, notes, sales_channel, mongo_id_customer, mongo_id_user, updated_at, deleted_at, restored_at) VALUES
('B001-0600', 'RECEIPT', 'Cash', 290.00, 0.00, 52.20, 342.20, 'PAID', 'Sale example 11', 'Store', 'PER006', 'PER002', NULL, NULL, NULL),
('B001-0601', 'RECEIPT', 'Transfer', 264.00, 13.20, 45.14, 295.94, 'PAID', 'Sale example 12', 'WhatsApp', 'PER007', 'PER003', NULL, NULL, NULL),
('F001-0702', 'INVOICE', 'Yape', 504.00, 0.00, 90.72, 594.72, 'PAID', 'Sale example 13', 'Web', 'PER008', 'PER019', NULL, NULL, NULL),
('B001-0603', 'RECEIPT', 'Plin', 544.00, 0.00, 97.92, 641.92, 'PAID', 'Sale example 14', 'Phone', 'PER009', 'PER020', DATEADD(day, -1, GETDATE()), NULL, NULL),
('F001-0704', 'INVOICE', 'Cash', 378.00, 0.00, 68.04, 446.04, 'PAID', 'Sale example 15', 'Other', 'PER010', 'PER002', NULL, NULL, NULL),
('B001-0605', 'RECEIPT', 'Transfer', 78.00, 3.90, 13.34, 87.44, 'PAID', 'Sale example 16', 'Store', 'PER011', 'PER003', NULL, NULL, NULL),
('B001-0606', 'RECEIPT', 'Yape', 288.00, 0.00, 51.84, 339.84, 'PAID', 'Sale example 17', 'WhatsApp', 'PER012', 'PER019', NULL, NULL, NULL),
('F001-0707', 'INVOICE', 'Plin', 296.00, 0.00, 53.28, 349.28, 'PAID', 'Sale example 18', 'Web', 'PER013', 'PER020', NULL, NULL, NULL),
('B001-0608', 'RECEIPT', 'Cash', 260.00, 0.00, 46.80, 306.80, 'PAID', 'Sale example 19', 'Phone', 'PER014', 'PER002', DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE())),
('B001-0609', 'RECEIPT', 'Transfer', 528.00, 26.40, 90.29, 591.89, 'PAID', 'Sale example 20', 'Other', 'PER015', 'PER003', NULL, NULL, NULL),
('B001-0610', 'RECEIPT', 'Yape', 805.00, 0.00, 144.90, 949.90, 'PAID', 'Sale example 21', 'Store', 'PER016', 'PER019', NULL, NULL, NULL),
('B001-0611', 'RECEIPT', 'Plin', 816.00, 0.00, 146.88, 962.88, 'PAID', 'Sale example 22', 'WhatsApp', 'PER017', 'PER020', NULL, NULL, NULL),
('F001-0712', 'INVOICE', 'Cash', 594.00, 0.00, 106.92, 700.92, 'PAID', 'Sale example 23', 'Web', 'PER018', 'PER002', NULL, NULL, NULL),
('B001-0613', 'RECEIPT', 'Transfer', 98.00, 4.90, 16.76, 109.86, 'PAID', 'Sale example 24', 'Phone', 'PER037', 'PER003', NULL, NULL, NULL),
('F001-0714', 'INVOICE', 'Yape', 45.00, 0.00, 8.10, 53.10, 'PAID', 'Sale example 25', 'Other', 'PER038', 'PER019', NULL, NULL, NULL),
('B001-0615', 'RECEIPT', 'Plin', 72.00, 0.00, 12.96, 84.96, 'PAID', 'Sale example 26', 'Store', 'PER039', 'PER020', NULL, NULL, NULL),
('B001-0616', 'RECEIPT', 'Cash', 180.00, 0.00, 32.40, 212.40, 'PAID', 'Sale example 27', 'WhatsApp', 'PER040', 'PER002', DATEADD(day, -1, GETDATE()), NULL, NULL),
('F001-0717', 'INVOICE', 'Transfer', 198.00, 9.90, 33.86, 221.96, 'PAID', 'Sale example 28', 'Web', 'PER042', 'PER003', NULL, NULL, NULL),
('B001-0618', 'RECEIPT', 'Yape', 588.00, 0.00, 105.84, 693.84, 'PAID', 'Sale example 29', 'Phone', 'PER043', 'PER019', NULL, NULL, NULL),
('B001-0619', 'RECEIPT', 'Plin', 488.00, 0.00, 87.84, 575.84, 'PAID', 'Sale example 30', 'Other', 'PER044', 'PER020', NULL, NULL, NULL),
('F001-0720', 'INVOICE', 'Cash', 819.00, 0.00, 147.42, 966.42, 'PAID', 'Sale example 31', 'Store', 'PER045', 'PER002', NULL, NULL, NULL),
('B001-0621', 'RECEIPT', 'Transfer', 158.00, 7.90, 27.02, 177.12, 'PAID', 'Sale example 32', 'WhatsApp', 'PER046', 'PER003', NULL, NULL, NULL),
('B001-0622', 'RECEIPT', 'Yape', 87.00, 0.00, 15.66, 102.66, 'PAID', 'Sale example 33', 'Web', 'PER047', 'PER019', DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE())),
('F001-0723', 'INVOICE', 'Plin', 140.00, 0.00, 25.20, 165.20, 'PAID', 'Sale example 34', 'Phone', 'PER048', 'PER020', NULL, NULL, NULL),
('B001-0624', 'RECEIPT', 'Cash', 385.00, 0.00, 69.30, 454.30, 'PAID', 'Sale example 35', 'Other', 'PER049', 'PER002', NULL, NULL, NULL),
('B001-0625', 'RECEIPT', 'Transfer', 588.00, 29.40, 100.55, 659.15, 'PENDING', 'Sale example 36', 'Store', 'PER050', 'PER003', NULL, NULL, NULL),
('B001-0626', 'RECEIPT', 'Yape', 868.00, 0.00, 156.24, 1024.24, 'PENDING', 'Sale example 37', 'WhatsApp', 'PER006', 'PER019', NULL, NULL, NULL),
('B001-0627', 'RECEIPT', 'Plin', 1104.00, 0.00, 198.72, 1302.72, 'PENDING', 'Sale example 38', 'Web', 'PER007', 'PER020', NULL, NULL, NULL),
('F001-0728', 'INVOICE', 'Cash', 405.00, 0.00, 72.90, 477.90, 'PENDING', 'Sale example 39', 'Phone', 'PER008', 'PER002', NULL, NULL, NULL),
('B001-0629', 'RECEIPT', 'Transfer', 106.00, 5.30, 18.13, 118.83, 'PENDING', 'Sale example 40', 'Other', 'PER009', 'PER003', NULL, NULL, NULL),
('F001-0730', 'INVOICE', 'Yape', 192.00, 0.00, 34.56, 226.56, 'PENDING', 'Sale example 41', 'Store', 'PER010', 'PER019', NULL, NULL, NULL),
('B001-0631', 'RECEIPT', 'Plin', 192.00, 0.00, 34.56, 226.56, 'PENDING', 'Sale example 42', 'WhatsApp', 'PER011', 'PER020', NULL, NULL, NULL),
('B001-0632', 'RECEIPT', 'Cash', 275.00, 0.00, 49.50, 324.50, 'PENDING', 'Sale example 43', 'Web', 'PER012', 'PER002', NULL, NULL, NULL),
('F001-0733', 'INVOICE', 'Transfer', 414.00, 20.70, 70.79, 464.09, 'PENDING', 'Sale example 44', 'Phone', 'PER013', 'PER003', DATEADD(day, -1, GETDATE()), NULL, NULL),
('B001-0634', 'RECEIPT', 'Yape', 756.00, 0.00, 136.08, 892.08, 'PENDING', 'Sale example 45', 'Other', 'PER014', 'PER019', NULL, NULL, NULL),
('B001-0635', 'RECEIPT', 'Plin', 1056.00, 0.00, 190.08, 1246.08, 'CANCELLED', 'Sale example 46', 'Store', 'PER015', 'PER020', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('B001-0636', 'RECEIPT', 'Cash', 279.00, 0.00, 50.22, 329.22, 'CANCELLED', 'Sale example 47', 'WhatsApp', 'PER016', 'PER002', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('B001-0637', 'RECEIPT', 'Transfer', 166.00, 8.30, 28.39, 186.09, 'CANCELLED', 'Sale example 48', 'Web', 'PER017', 'PER003', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('F001-0738', 'INVOICE', 'Yape', 171.00, 0.00, 30.78, 201.78, 'CANCELLED', 'Sale example 49', 'Phone', 'PER018', 'PER019', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('B001-0639', 'RECEIPT', 'Plin', 284.00, 0.00, 51.12, 335.12, 'CANCELLED', 'Sale example 50', 'Other', 'PER037', 'PER020', DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()));


-- SALE_DETAILS (50) -- same batch (FEFO) used in the corresponding purchase
INSERT INTO SALE_DETAILS(quantity, unit_price, item_discount, SALES_id_sale, mongo_id_product, mongo_id_presentation, mongo_id_batch) VALUES
(10,  38.00,  0.00, 1,  'PRD001', 'PST001', 'LOT001'),
(20,  85.00, 85.00, 2,  'PRD003', 'PST003', 'LOT003'),
(10,  25.00,  0.00, 3,  'PRD002', 'PST002', 'LOT002'),
( 4, 130.00, 26.00, 4,  'PRD005', 'PST005', 'LOT005'),
(20,  85.00,  0.00, 5,  'PRD003', 'PST003', 'LOT003'),
(10,  62.00,  0.00, 6,  'PRD006', 'PST006', 'LOT006'),
( 4, 280.00, 56.00, 7,  'PRD007', 'PST007', 'LOT007'),
(10,  45.00,  0.00, 8,  'PRD008', 'PST008', 'LOT008'),
(15, 120.00, 90.00, 9,  'PRD009', 'PST009', 'LOT009'),
(15,  55.00,  0.00, 10, 'PRD010', 'PST010', 'LOT010');


INSERT INTO SALE_DETAILS(quantity, unit_price, item_discount, SALES_id_sale, mongo_id_product, mongo_id_presentation, mongo_id_batch) VALUES
(5, 58.00, 0.00, 11, 'PRD011', 'PST011', 'LOT011'),
(6, 44.00, 13.20, 12, 'PRD012', 'PST012', 'LOT012'),
(7, 72.00, 0.00, 13, 'PRD013', 'PST013', 'LOT013'),
(8, 68.00, 0.00, 14, 'PRD014', 'PST014', 'LOT014'),
(9, 42.00, 0.00, 15, 'PRD015', 'PST015', 'LOT015'),
(2, 39.00, 3.90, 16, 'PRD016', 'PST016', 'LOT016'),
(3, 96.00, 0.00, 17, 'PRD017', 'PST017', 'LOT017'),
(4, 74.00, 0.00, 18, 'PRD018', 'PST018', 'LOT018'),
(5, 52.00, 0.00, 19, 'PRD019', 'PST019', 'LOT019'),
(6, 88.00, 26.40, 20, 'PRD020', 'PST020', 'LOT020'),
(7, 115.00, 0.00, 21, 'PRD021', 'PST021', 'LOT021'),
(8, 102.00, 0.00, 22, 'PRD022', 'PST022', 'LOT022'),
(9, 66.00, 0.00, 23, 'PRD023', 'PST023', 'LOT023'),
(2, 49.00, 4.90, 24, 'PRD024', 'PST024', 'LOT024'),
(3, 15.00, 0.00, 25, 'PRD025', 'PST025', 'LOT025'),
(4, 18.00, 0.00, 26, 'PRD026', 'PST026', 'LOT026'),
(5, 36.00, 0.00, 27, 'PRD027', 'PST027', 'LOT027'),
(6, 33.00, 9.90, 28, 'PRD028', 'PST028', 'LOT028'),
(7, 84.00, 0.00, 29, 'PRD029', 'PST029', 'LOT029'),
(8, 61.00, 0.00, 30, 'PRD030', 'PST030', 'LOT030'),
(9, 91.00, 0.00, 31, 'PRD031', 'PST031', 'LOT031'),
(2, 79.00, 7.90, 32, 'PRD032', 'PST032', 'LOT032'),
(3, 29.00, 0.00, 33, 'PRD033', 'PST033', 'LOT033'),
(4, 35.00, 0.00, 34, 'PRD034', 'PST034', 'LOT034'),
(5, 77.00, 0.00, 35, 'PRD035', 'PST035', 'LOT035'),
(6, 98.00, 29.40, 36, 'PRD036', 'PST036', 'LOT036'),
(7, 124.00, 0.00, 37, 'PRD037', 'PST037', 'LOT037'),
(8, 138.00, 0.00, 38, 'PRD038', 'PST038', 'LOT038'),
(9, 45.00, 0.00, 39, 'PRD039', 'PST039', 'LOT039'),
(2, 53.00, 5.30, 40, 'PRD040', 'PST040', 'LOT040'),
(3, 64.00, 0.00, 41, 'PRD041', 'PST041', 'LOT041'),
(4, 48.00, 0.00, 42, 'PRD042', 'PST042', 'LOT042'),
(5, 55.00, 0.00, 43, 'PRD043', 'PST043', 'LOT043'),
(6, 69.00, 20.70, 44, 'PRD044', 'PST044', 'LOT044'),
(7, 108.00, 0.00, 45, 'PRD045', 'PST045', 'LOT045'),
(8, 132.00, 0.00, 46, 'PRD046', 'PST046', 'LOT046'),
(9, 31.00, 0.00, 47, 'PRD047', 'PST047', 'LOT047'),
(2, 83.00, 8.30, 48, 'PRD048', 'PST048', 'LOT048'),
(3, 57.00, 0.00, 49, 'PRD049', 'PST049', 'LOT049'),
(4, 71.00, 0.00, 50, 'PRD050', 'PST050', 'LOT050');


-- DELIVERIES (50)
-- UBIGEO_id_ubigeo: the real destination of the delivery (not
-- always the customer's ubigeo -- row 3 is 'Pickup' and uses the
-- store's own ubigeo, id 1 = Ate, Lima).
INSERT INTO DELIVERIES(delivery_type, reference, delivery_address, UBIGEO_id_ubigeo, scheduled_date, actual_date, status, notes, SALES_id_sale) VALUES
('Delivery', 'San Vicente de Cañete', 'Fundo Los Laureles, San Vicente de Cañete', 2, GETDATE(), GETDATE(), 'DELIVERED', 'Delivered without issues', 1),
('Delivery', 'Imperial', 'Av. Cutervo 350, Imperial', 3, GETDATE(), GETDATE(), 'DELIVERED', 'Required 2 trips', 2),
('Pickup', 'Mala', 'Main store, Mala', 1, GETDATE(), GETDATE(), 'DELIVERED', 'Picked up at the store', 3),
('Delivery', 'Nuevo Imperial', 'Parcela 14, Nuevo Imperial', 4, GETDATE(), GETDATE(), 'DELIVERED', 'Delivered without issues', 4),
('Delivery', 'Mala', 'Km 48 Carretera Central, Mala', 1, DATEADD(day,2, GETDATE()), NULL, 'PENDING', 'Pending coordination', 5),
('Delivery', 'Cerro Azul', 'Calle Huancavelica 230, Cerro Azul', 6, GETDATE(), GETDATE(), 'DELIVERED', 'Left with the front desk', 6),
('Courier', 'Chilca', 'Av. Industrial 580, Chilca', 7, GETDATE(), GETDATE(), 'DELIVERED', 'Olva Courier', 7),
('Delivery', 'Asia', 'Jr. Amazonas 1240, Asia', 8, GETDATE(), GETDATE(), 'DELIVERED', 'No remarks', 8),
('Delivery', 'Calango', 'Sector Huallanca, Calango', 9, DATEADD(day,1, GETDATE()), NULL, 'ON_THE_WAY', 'En route, confirm arrival', 9),
('Delivery', 'Coayllo', 'Barrio Salcedo, Coayllo', 10, DATEADD(day,3, GETDATE()), NULL, 'PENDING', 'Coordinate with customer', 10);
GO


INSERT INTO DELIVERIES(delivery_type, reference, delivery_address, UBIGEO_id_ubigeo, scheduled_date, actual_date, status, notes, SALES_id_sale, updated_at, deleted_at, restored_at) VALUES
('Delivery', 'Lunahuaná', 'Delivery reference 11, Lunahuaná', 11, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 11', 11, NULL, NULL, NULL),
('Pickup', 'Pacarán', 'Delivery reference 12, Pacarán', 12, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 12', 12, NULL, NULL, NULL),
('Courier', 'San Antonio', 'Delivery reference 13, San Antonio', 13, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 13', 13, NULL, NULL, NULL),
('Delivery', 'San Luis', 'Delivery reference 14, San Luis', 14, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 14', 14, DATEADD(day, -1, GETDATE()), DATEADD(day, -2, GETDATE()), NULL),
('Pickup', 'Santa Cruz de Flores', 'Delivery reference 15, Santa Cruz de Flores', 15, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 15', 15, NULL, NULL, NULL),
('Courier', 'Zúñiga', 'Delivery reference 16, Zúñiga', 16, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 16', 16, DATEADD(day, -1, GETDATE()), NULL, NULL),
('Delivery', 'Lurín', 'Delivery reference 17, Lurín', 17, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 17', 17, NULL, NULL, NULL),
('Pickup', 'Pachacámac', 'Delivery reference 18, Pachacámac', 18, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 18', 18, NULL, NULL, NULL),
('Courier', 'Villa El Salvador', 'Delivery reference 19, Villa El Salvador', 19, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 19', 19, DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE())),
('Delivery', 'Villa María del Triunfo', 'Delivery reference 20, Villa María del Triunfo', 20, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 20', 20, NULL, NULL, NULL),
('Pickup', 'San Juan de Miraflores', 'Delivery reference 21, San Juan de Miraflores', 21, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 21', 21, NULL, NULL, NULL),
('Courier', 'Punta Hermosa', 'Delivery reference 22, Punta Hermosa', 22, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 22', 22, NULL, NULL, NULL),
('Delivery', 'Punta Negra', 'Delivery reference 23, Punta Negra', 23, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 23', 23, NULL, NULL, NULL),
('Pickup', 'San Bartolo', 'Delivery reference 24, San Bartolo', 24, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 24', 24, DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('Courier', 'Santa María del Mar', 'Delivery reference 25, Santa María del Mar', 25, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 25', 25, NULL, NULL, NULL),
('Delivery', 'Chorrillos', 'Delivery reference 26, Chorrillos', 26, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 26', 26, DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE())),
('Pickup', 'Barranco', 'Delivery reference 27, Barranco', 27, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 27', 27, DATEADD(day, -1, GETDATE()), NULL, NULL),
('Courier', 'Miraflores', 'Delivery reference 28, Miraflores', 28, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 28', 28, NULL, NULL, NULL),
('Delivery', 'San Isidro', 'Delivery reference 29, San Isidro', 29, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 29', 29, DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('Pickup', 'San Borja', 'Delivery reference 30, San Borja', 30, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 30', 30, NULL, NULL, NULL),
('Courier', 'La Molina', 'Delivery reference 31, La Molina', 31, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 31', 31, DATEADD(day, -1, GETDATE()), NULL, NULL),
('Delivery', 'Santiago de Surco', 'Delivery reference 32, Santiago de Surco', 32, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 32', 32, NULL, NULL, NULL),
('Pickup', 'Surquillo', 'Delivery reference 33, Surquillo', 33, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 33', 33, DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE())),
('Courier', 'Jesús María', 'Delivery reference 34, Jesús María', 34, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 34', 34, DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('Delivery', 'Lince', 'Delivery reference 35, Lince', 35, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 35', 35, NULL, NULL, NULL),
('Pickup', 'San Miguel', 'Delivery reference 36, San Miguel', 36, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 36', 36, NULL, NULL, NULL),
('Courier', 'Pueblo Libre', 'Delivery reference 37, Pueblo Libre', 37, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 37', 37, NULL, NULL, NULL),
('Delivery', 'Breña', 'Delivery reference 38, Breña', 38, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 38', 38, NULL, NULL, NULL),
('Pickup', 'Lima', 'Delivery reference 39, Lima', 39, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 39', 39, DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE())),
('Courier', 'Rímac', 'Delivery reference 40, Rímac', 40, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 40', 40, NULL, NULL, NULL),
('Delivery', 'Independencia', 'Delivery reference 41, Independencia', 41, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 41', 41, NULL, NULL, NULL),
('Pickup', 'Los Olivos', 'Delivery reference 42, Los Olivos', 42, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 42', 42, NULL, NULL, NULL),
('Courier', 'San Martín de Porres', 'Delivery reference 43, San Martín de Porres', 43, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 43', 43, NULL, NULL, NULL),
('Delivery', 'Comas', 'Delivery reference 44, Comas', 44, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 44', 44, DATEADD(day, -1, GETDATE()), DATEADD(day, -2, GETDATE()), NULL),
('Pickup', 'Carabayllo', 'Delivery reference 45, Carabayllo', 45, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 45', 45, NULL, NULL, NULL),
('Courier', 'Ancón', 'Delivery reference 46, Ancón', 46, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 46', 46, NULL, NULL, NULL),
('Delivery', 'Santa Rosa', 'Delivery reference 47, Santa Rosa', 47, DATEADD(day, 2, GETDATE()), NULL, 'PENDING', 'Delivery case 47', 47, NULL, NULL, NULL),
('Pickup', 'Puente Piedra', 'Delivery reference 48, Puente Piedra', 48, DATEADD(day, 1, GETDATE()), NULL, 'ON_THE_WAY', 'Delivery case 48', 48, DATEADD(day, -1, GETDATE()), NULL, NULL),
('Courier', 'Ate', 'Delivery reference 49, Ate', 49, DATEADD(day, 3, GETDATE()), NULL, 'CANCELLED', 'Delivery case 49', 49, DATEADD(day, -1, GETDATE()), DATEADD(day, -1, GETDATE()), NULL),
('Delivery', 'Lurigancho-Chosica', 'Delivery reference 50, Lurigancho-Chosica', 50, DATEADD(day, -1, GETDATE()), GETDATE(), 'DELIVERED', 'Delivery case 50', 50, DATEADD(day, -1, GETDATE()), NULL, DATEADD(day, -1, GETDATE()));


-- ============================================================
-- VERIFICATION
-- ============================================================
SELECT 'UBIGEO'                AS TableName, COUNT(*) AS Records FROM UBIGEO
UNION ALL SELECT 'PURCHASES',             COUNT(*) FROM PURCHASES
UNION ALL SELECT 'PURCHASE_DETAILS',      COUNT(*) FROM PURCHASE_DETAILS
UNION ALL SELECT 'SALES',                 COUNT(*) FROM SALES
UNION ALL SELECT 'SALE_DETAILS',          COUNT(*) FROM SALE_DETAILS
UNION ALL SELECT 'DELIVERIES',            COUNT(*) FROM DELIVERIES;
GO

