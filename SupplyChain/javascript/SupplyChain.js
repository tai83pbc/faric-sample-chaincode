/*
 * javascript
 * Chaincode Quan Ly Chuoi Cung Ung (Supply Chain) - UPDATED VERSION
 * Hỗ trợ: Products, Lots, Suppliers, Customers, Warehouse Orders
 */
'use strict';
const { Contract } = require('fabric-contract-api');

class SupplyChain extends Contract {

    async initLedger(ctx) {
        console.info('============= START: Khởi Tạo Dữ Liệu ===========');
        
        // Products
        const products = [
            {
                maSP: 'SP001',
                tenSP: 'Laptop Dell XPS 13',
                owner: 'admin',
                location: 'Kho A - Ha Noi',
                dateAdded: '2024-01-01',
                warehouseId: 'WH-admin',
                docType: 'product'
            },
            {
                maSP: 'SP002',
                tenSP: 'Iphone 15 Pro',
                owner: 'admin',
                location: 'Kho B - HCM',
                dateAdded: '2024-01-05',
                warehouseId: 'WH-admin',
                docType: 'product'
            },
            {
                maSP: 'SP003',
                tenSP: 'May In Canon P100',
                owner: 'manager1',
                location: 'Showroom 1 - Da Nang',
                dateAdded: '2024-01-10',
                warehouseId: 'WH-manager1',
                docType: 'product'
            }
        ];

        for (let product of products) {
            await ctx.stub.putState(product.maSP, Buffer.from(JSON.stringify(product)));
            console.info('Đã thêm sản phẩm:', product.maSP);
        }

        // Lots
        const lots = [
            {
                maLot: 'LOT001',
                productType: 'Laptop Dell',
                quantity: 50,
                shipper: 'Vận Chuyển A',
                status: 'In Transit',
                docType: 'lot'
            },
            {
                maLot: 'LOT002',
                productType: 'Iphone 15',
                quantity: 100,
                shipper: 'Vận Chuyển B',
                status: 'Delivered',
                docType: 'lot'
            }
        ];

        for (let lot of lots) {
            await ctx.stub.putState(lot.maLot, Buffer.from(JSON.stringify(lot)));
            console.info('Đã thêm Lô Hàng:', lot.maLot);
        }

        // Suppliers
        const suppliers = [
            {
                supplierId: 'SUP-001',
                name: 'ABC Electronics Ltd',
                contact: 'Nguyen Van A',
                email: 'contact@abc.com',
                phone: '0123456789',
                address: '123 Le Loi, Ha Noi',
                taxCode: '0123456789',
                status: 'ACTIVE',
                docType: 'supplier'
            }
        ];

        for (let supplier of suppliers) {
            await ctx.stub.putState(supplier.supplierId, Buffer.from(JSON.stringify(supplier)));
            console.info('Đã thêm Supplier:', supplier.supplierId);
        }

        // Customers
        const customers = [
            {
                customerId: 'CUS-001',
                name: 'XYZ Retail Store',
                type: 'RETAIL',
                contact: 'Tran Thi B',
                email: 'xyz@retail.com',
                phone: '0987654321',
                address: '456 Tran Hung Dao, HCM',
                status: 'ACTIVE',
                docType: 'customer'
            }
        ];

        for (let customer of customers) {
            await ctx.stub.putState(customer.customerId, Buffer.from(JSON.stringify(customer)));
            console.info('Đã thêm Customer:', customer.customerId);
        }

        console.info('============= END: Khởi Tạo Dữ Liệu ===========');
    }

    // ==================== PRODUCT FUNCTIONS ====================

    async queryProduct(ctx, maSP) {
        const productAsBytes = await ctx.stub.getState(maSP);
        if (!productAsBytes || productAsBytes.length === 0) {
            throw new Error(`Sản phẩm ${maSP} không tồn tại`);
        }
        return productAsBytes.toString();
    }

    async createProduct(ctx, maSP, tenSP, owner, location, dateAdded, warehouseId) {
        console.info('============= START: Tạo Sản Phẩm Mới ===========');

        const exists = await ctx.stub.getState(maSP);
        if (exists && exists.length > 0) {
            throw new Error(`Sản phẩm ${maSP} đã tồn tại`);
        }

        const product = {
            docType: 'product',
            maSP: maSP,
            tenSP: tenSP,
            owner: owner,
            location: location,
            dateAdded: dateAdded,
            warehouseId: warehouseId || owner // Default warehouse = owner
        };

        await ctx.stub.putState(maSP, Buffer.from(JSON.stringify(product)));
        console.info('============= END: Tạo Sản Phẩm Mới ===========');
        return JSON.stringify(product);
    }

    async queryAllProducts(ctx) {
        return await this._queryByDocType(ctx, 'product');
    }

    async updateProductDetails(ctx, maSP, tenSP, owner, location, dateAdded) {
        console.info('============= START: Cập Nhật Sản Phẩm ===========');
        const productAsBytes = await ctx.stub.getState(maSP);
        if (!productAsBytes || productAsBytes.length === 0) {
            throw new Error(`Sản phẩm ${maSP} không tồn tại`);
        }

        const product = JSON.parse(productAsBytes.toString());
        product.tenSP = tenSP;
        product.owner = owner;
        product.location = location;
        product.dateAdded = dateAdded;

        await ctx.stub.putState(maSP, Buffer.from(JSON.stringify(product)));
        console.info('============= END: Cập Nhật Sản Phẩm ===========');
        return JSON.stringify(product);
    }

    async deleteProduct(ctx, maSP) {
        console.info('============= START: Xóa Sản Phẩm ===========');
        const exists = await ctx.stub.getState(maSP);
        if (!exists || exists.length === 0) {
            throw new Error(`Sản phẩm ${maSP} không tồn tại`);
        }
        await ctx.stub.deleteState(maSP);
        console.info('============= END: Xóa Sản Phẩm ===========');
        return JSON.stringify({ message: `Đã xóa sản phẩm ${maSP}` });
    }

    async transferOwnership(ctx, maSP, newOwner, newLocation) {
        console.info('============= START: Chuyển Giao Sản Phẩm ===========');
        const productAsBytes = await ctx.stub.getState(maSP);
        if (!productAsBytes || productAsBytes.length === 0) {
            throw new Error(`Sản phẩm ${maSP} không tồn tại`);
        }

        const product = JSON.parse(productAsBytes.toString());
        product.owner = newOwner;
        product.location = newLocation;

        await ctx.stub.putState(maSP, Buffer.from(JSON.stringify(product)));
        console.info(`Chuyển sản phẩm ${maSP} sang Owner ${newOwner}`);
        console.info('============= END: Chuyển Giao Sản Phẩm ===========');
        return JSON.stringify(product);
    }

    async queryProductsByOwner(ctx, owner) {
        const allProducts = JSON.parse(await this.queryAllProducts(ctx));
        const result = allProducts.filter(item => item.Record.owner === owner);
        return JSON.stringify(result);
    }

    // ==================== LOT FUNCTIONS ====================

    async queryLot(ctx, maLot) {
        const lotAsBytes = await ctx.stub.getState(maLot);
        if (!lotAsBytes || lotAsBytes.length === 0) {
            throw new Error(`Lô hàng ${maLot} không tồn tại`);
        }
        return lotAsBytes.toString();
    }

    async createLot(ctx, maLot, productType, quantity, shipper, status) {
        const lot = {
            docType: 'lot',
            maLot: maLot,
            productType: productType,
            quantity: parseInt(quantity),
            shipper: shipper,
            status: status
        };
        await ctx.stub.putState(maLot, Buffer.from(JSON.stringify(lot)));
        return JSON.stringify(lot);
    }

    async queryAllLots(ctx) {
        return await this._queryByDocType(ctx, 'lot');
    }

    async updateLotStatus(ctx, maLot, newStatus) {
        const lotAsBytes = await ctx.stub.getState(maLot);
        if (!lotAsBytes || lotAsBytes.length === 0) {
            throw new Error(`Lô hàng ${maLot} không tồn tại`);
        }
        const lot = JSON.parse(lotAsBytes.toString());
        lot.status = newStatus;
        await ctx.stub.putState(maLot, Buffer.from(JSON.stringify(lot)));
        return JSON.stringify(lot);
    }

    // ==================== SUPPLIER FUNCTIONS ====================

    async createSupplier(ctx, supplierId, supplierDataJSON) {
        console.info('============= START: Tạo Supplier ===========');
        
        const exists = await ctx.stub.getState(supplierId);
        if (exists && exists.length > 0) {
            throw new Error(`Supplier ${supplierId} đã tồn tại`);
        }

        const supplierData = JSON.parse(supplierDataJSON);
        supplierData.docType = 'supplier';
        
        await ctx.stub.putState(supplierId, Buffer.from(JSON.stringify(supplierData)));
        console.info('============= END: Tạo Supplier ===========');
        return JSON.stringify({ message: 'Supplier created successfully', supplierId });
    }

    async queryAllSuppliers(ctx) {
        return await this._queryByDocType(ctx, 'supplier');
    }

    async updateSupplier(ctx, supplierId, updateDataJSON) {
        const exists = await ctx.stub.getState(supplierId);
        if (!exists || exists.length === 0) {
            throw new Error(`Supplier ${supplierId} không tồn tại`);
        }

        const supplier = JSON.parse(exists.toString());
        const updateData = JSON.parse(updateDataJSON);

        // Merge data
        const updatedSupplier = { ...supplier, ...updateData };
        updatedSupplier.docType = 'supplier'; // Đảm bảo docType không bị ghi đè

        await ctx.stub.putState(supplierId, Buffer.from(JSON.stringify(updatedSupplier)));
        return JSON.stringify({ message: 'Supplier updated successfully' });
    }

    async updateSupplierStatus(ctx, supplierId, newStatus) {
        const exists = await ctx.stub.getState(supplierId);
        if (!exists || exists.length === 0) {
            throw new Error(`Supplier ${supplierId} không tồn tại`);
        }

        const supplier = JSON.parse(exists.toString());
        supplier.status = newStatus;

        await ctx.stub.putState(supplierId, Buffer.from(JSON.stringify(supplier)));
        return JSON.stringify({ message: 'Supplier status updated' });
    }

    async querySupplierHistory(ctx, supplierId) {
        const iterator = await ctx.stub.getHistoryForKey(supplierId);
        const history = [];
        let result = await iterator.next();

        while (!result.done) {
            const record = {
                txId: result.value.txId,
                timestamp: new Date(result.value.timestamp.seconds.low * 1000).toISOString(),
                isDelete: result.value.isDelete.toString(),
                value: result.value.value.toString('utf8')
            };
            history.push(record);
            result = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(history);
    }

    // ==================== CUSTOMER FUNCTIONS ====================

    async createCustomer(ctx, customerId, customerDataJSON) {
        console.info('============= START: Tạo Customer ===========');
        
        const exists = await ctx.stub.getState(customerId);
        if (exists && exists.length > 0) {
            throw new Error(`Customer ${customerId} đã tồn tại`);
        }

        const customerData = JSON.parse(customerDataJSON);
        customerData.docType = 'customer';
        
        await ctx.stub.putState(customerId, Buffer.from(JSON.stringify(customerData)));
        console.info('============= END: Tạo Customer ===========');
        return JSON.stringify({ message: 'Customer created successfully', customerId });
    }

    async queryAllCustomers(ctx) {
        return await this._queryByDocType(ctx, 'customer');
    }

    async updateCustomer(ctx, customerId, updateDataJSON) {
        const exists = await ctx.stub.getState(customerId);
        if (!exists || exists.length === 0) {
            throw new Error(`Customer ${customerId} không tồn tại`);
        }

        const customer = JSON.parse(exists.toString());
        const updateData = JSON.parse(updateDataJSON);

        const updatedCustomer = { ...customer, ...updateData };
        updatedCustomer.docType = 'customer';

        await ctx.stub.putState(customerId, Buffer.from(JSON.stringify(updatedCustomer)));
        return JSON.stringify({ message: 'Customer updated successfully' });
    }

    async updateCustomerStatus(ctx, customerId, newStatus) {
        const exists = await ctx.stub.getState(customerId);
        if (!exists || exists.length === 0) {
            throw new Error(`Customer ${customerId} không tồn tại`);
        }

        const customer = JSON.parse(exists.toString());
        customer.status = newStatus;

        await ctx.stub.putState(customerId, Buffer.from(JSON.stringify(customer)));
        return JSON.stringify({ message: 'Customer status updated' });
    }

    async queryCustomerHistory(ctx, customerId) {
        const iterator = await ctx.stub.getHistoryForKey(customerId);
        const history = [];
        let result = await iterator.next();

        while (!result.done) {
            const record = {
                txId: result.value.txId,
                timestamp: new Date(result.value.timestamp.seconds.low * 1000).toISOString(),
                isDelete: result.value.isDelete.toString(),
                value: result.value.value.toString('utf8')
            };
            history.push(record);
            result = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(history);
    }

    // ==================== WAREHOUSE ORDER FUNCTIONS ====================

    async createWarehouseOrder(ctx, orderId, orderDataJSON) {
        console.info('============= START: Tạo Warehouse Order ===========');
        
        const exists = await ctx.stub.getState(orderId);
        if (exists && exists.length > 0) {
            throw new Error(`Order ${orderId} đã tồn tại`);
        }

        const orderData = JSON.parse(orderDataJSON);
        orderData.docType = 'warehouseOrder';
        
        await ctx.stub.putState(orderId, Buffer.from(JSON.stringify(orderData)));
        console.info('============= END: Tạo Warehouse Order ===========');
        return JSON.stringify({ message: 'Warehouse order created successfully', orderId });
    }

    async queryWarehouseOrders(ctx) {
        return await this._queryByDocType(ctx, 'warehouseOrder');
    }

    async updateOrderStatus(ctx, orderId, newStatus) {
        const exists = await ctx.stub.getState(orderId);
        if (!exists || exists.length === 0) {
            throw new Error(`Order ${orderId} không tồn tại`);
        }

        const order = JSON.parse(exists.toString());
        order.status = newStatus;
        order.updatedAt = new Date().toISOString();

        await ctx.stub.putState(orderId, Buffer.from(JSON.stringify(order)));
        return JSON.stringify({ message: 'Order status updated' });
    }

    // ==================== HELPER FUNCTIONS ====================

    // Helper: Query theo docType
    async _queryByDocType(ctx, docType) {
        const startKey = '';
        const endKey = '';
        const allResults = [];
        
        const iterator = await ctx.stub.getStateByRange(startKey, endKey);
        let result = await iterator.next();

        while (!result.done) {
            const strValue = Buffer.from(result.value.value).toString('utf8');
            let record;
            try {
                record = JSON.parse(strValue);
                if (!docType || record.docType === docType) {
                    allResults.push({ Key: result.value.key, Record: record });
                }
            } catch (err) {
                console.log(err);
            }
            result = await iterator.next();
        }
        await iterator.close();
        return JSON.stringify(allResults);
    }

    // Helper: Kiểm tra tồn tại
    async assetExists(ctx, id) {
        const asset = await ctx.stub.getState(id);
        return asset && asset.length > 0;
    }
}

module.exports = SupplyChain;
