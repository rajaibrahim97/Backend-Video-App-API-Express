import 'dotenv/config'
import { app } from "./app.js"
import connectDB from "./db/db.js"

connectDB()
.then(()=>{
    app.listen(process.env.PORT || 8000, ()=>{
        console.log(`Server is runing at port at port: ${process.env.PORT}`);
    })
})
.catch((err)=>{
    console.log('MONGODB CONNECTION FAILED ', err)
})



