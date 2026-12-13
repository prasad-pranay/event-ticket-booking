import express from "express";

const app = express();

app.get("/",(req,res)=>{
  res.json({"status":"Working!"})
})

const server = app.listen(8000, () => {
    console.log(`Server: http://localhost:8000`);
});
