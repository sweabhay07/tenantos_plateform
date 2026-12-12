const Tenant = require("../models/Tenant");
function getSubdomain(req) {
    const host = (req.headers["x-tenant-host"] || req.headers.host|| "")
    .split(":")[0]
    .toLowerCase()
    .trim();
    const parts = host.split(".");
    if (parts.length === 2&& parts[1]==="localhost") {
        return parts[0]==="localhost" ||parts[0]==="www" ? null : parts[0];
    }if (parts.length >=3) {
        return parts[0]==="www"?null:parts[0];
    }

        return null;
    }
    async function resolveTenant(req, res, next) {
        try{
            const subdomain = getSubdomain(req);
            if (!subdomain) {
                return res.status(400).json({error:"Subdomain not found in request"});
            }
            const tenant = await Tenant.findOne({subdomain:subdomain});
            if (!tenant) {
                return res.status(404).json({error:"Tenant not found"});
            }
            req.tenant = tenant;
            next(); 
        }catch (error) {
            next(error);
        }
    }
    module.exports = resolveTenant;
