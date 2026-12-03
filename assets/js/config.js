"use strict";

// BƯỚC 1: Sửa URL/danh mục tại đây, không rải URL ra các trang.
const SHOP_CONFIG = {
    baseURL: "https://dummyjson.com/products/",
    categories: { laptops: "Laptop", "mobile-accessories": "Phụ kiện" },
    placeholder: "assets/images/product-placeholder.svg",
    cartKey: "qmc_cart_items",
    userKey: "qmc_current_user",
    usersKey: "qmc_users",
    ordersKey: "qmc_orders",
    // PC là dữ liệu quán demo, không phải laptop được đổi tên từ DummyJSON.
    pcURL: "data/pc-demo.json"
};
