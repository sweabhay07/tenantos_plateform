const express= require("express");
const Tenant = require("../models/Tenant");
const resolveTenant = require("../middleware/resolveTenant");
const router = express.Router();
router.post("/seed", async (req, res, next) => {
    try {
        const tenants = [
            {
                subdomain: "company-a",
                name: "Company A",
                dbUri: process.env.MONGO_URI,
            },
            {
                subdomain: "company-b",
                name: "Company B",
                dbUri: process.env.MONGO_URI,
            },
        ];
        for(const item of tenants) {
            await Tenant.findOneAndUpdate(
                {subdomain:item.subdomain},
                  {$set:item},
                {upsert:true, new:true}
                );
            }
            res.json({success:true, message:"Tenants seeded successfully"});
        } catch (error) {
            next(error);
        }
    });
    router.get("/current", resolveTenant, (req, res) => {
        res.json({
            success:true, 
            tenant:req.tenant
        });
    });
    module.exports = router;