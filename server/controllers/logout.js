
export default async function proceedLogout(req, res) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            error: true,
            status: 401,
            message: "cannot access logout without session"
        });
    }

    try{
        await new Promise((resolve, reject) => {
            req.session.destroy(err => {
                if (err) {
                    return reject(err);
                }

                res.clearCookie('connect.sid');
                return res.status(201).json({
                    success: true
                });
            });
        })
    }
    catch (err){
        return res.status(err.status || 500).json({redirectError: true , error: {status: err?.status}});
    }

}