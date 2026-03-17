var express = require('express');
var router = express.Router();
let inventoryModel = require('../schemas/inventories');

// GET all inventories (join với product)
router.get('/', async function (req, res, next) {
    try {
        let result = await inventoryModel.find().populate({
            path: 'product',
            select: 'title slug price category'
        });
        res.send(result);
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// GET inventory by ID (join với product)
router.get('/:id', async function (req, res, next) {
    try {
        let id = req.params.id;
        let result = await inventoryModel.findById(id).populate({
            path: 'product',
            select: 'title slug price category'
        });
        if (result) {
            res.send(result);
        } else {
            res.status(404).send({ message: "Inventory không tìm thấy" });
        }
    } catch (error) {
        res.status(404).send({ message: error.message });
    }
});

// POST /add-stock - Tăng stock theo quantity
router.post('/add-stock', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: "product và quantity (> 0) là bắt buộc" });
        }
        let inventory = await inventoryModel.findOneAndUpdate(
            { product: product },
            { $inc: { stock: quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        if (!inventory) {
            return res.status(404).send({ message: "Không tìm thấy inventory cho product này" });
        }
        res.send({
            message: `Đã thêm ${quantity} vào stock`,
            inventory
        });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST /remove-stock - Giảm stock theo quantity
router.post('/remove-stock', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: "product và quantity (> 0) là bắt buộc" });
        }

        // Kiểm tra stock hiện tại
        let current = await inventoryModel.findOne({ product: product });
        if (!current) {
            return res.status(404).send({ message: "Không tìm thấy inventory cho product này" });
        }
        if (current.stock < quantity) {
            return res.status(400).send({
                message: `Stock không đủ. Hiện có: ${current.stock}, yêu cầu: ${quantity}`
            });
        }

        let inventory = await inventoryModel.findOneAndUpdate(
            { product: product },
            { $inc: { stock: -quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        res.send({
            message: `Đã giảm ${quantity} từ stock`,
            inventory
        });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST /reservation - Giảm stock và tăng reserved theo quantity
router.post('/reservation', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: "product và quantity (> 0) là bắt buộc" });
        }

        let current = await inventoryModel.findOne({ product: product });
        if (!current) {
            return res.status(404).send({ message: "Không tìm thấy inventory cho product này" });
        }
        if (current.stock < quantity) {
            return res.status(400).send({
                message: `Stock không đủ để đặt trước. Hiện có: ${current.stock}, yêu cầu: ${quantity}`
            });
        }

        let inventory = await inventoryModel.findOneAndUpdate(
            { product: product },
            { $inc: { stock: -quantity, reserved: quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        res.send({
            message: `Đã đặt trước (reserve) ${quantity} sản phẩm`,
            inventory
        });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

// POST /sold - Giảm reserved và tăng soldCount theo quantity
router.post('/sold', async function (req, res, next) {
    try {
        let { product, quantity } = req.body;
        if (!product || !quantity || quantity <= 0) {
            return res.status(400).send({ message: "product và quantity (> 0) là bắt buộc" });
        }

        let current = await inventoryModel.findOne({ product: product });
        if (!current) {
            return res.status(404).send({ message: "Không tìm thấy inventory cho product này" });
        }
        if (current.reserved < quantity) {
            return res.status(400).send({
                message: `Reserved không đủ để xác nhận bán. Hiện có: ${current.reserved}, yêu cầu: ${quantity}`
            });
        }

        let inventory = await inventoryModel.findOneAndUpdate(
            { product: product },
            { $inc: { reserved: -quantity, soldCount: quantity } },
            { new: true }
        ).populate({ path: 'product', select: 'title slug price' });

        res.send({
            message: `Đã xác nhận bán ${quantity} sản phẩm`,
            inventory
        });
    } catch (error) {
        res.status(500).send({ message: error.message });
    }
});

module.exports = router;
