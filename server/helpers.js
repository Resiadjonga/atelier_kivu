const emailPattern=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmail=v=>typeof v==='string'&&emailPattern.test(v.trim());
const clean=v=>typeof v==='string'?v.trim():'';
module.exports={isEmail,clean};
