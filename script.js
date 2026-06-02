let API ="https://script.google.com/macros/s/AKfycbwMoGxwGCtbU-34hGUBKnY7u0Gh--JyzTEdQm4Nj2lotwd9v5sPIwrCXALK49OKxwU2/exec";

let products = [];
let headers = [];
let cart = [];
let suppliers = [];
let currentViewProducts = [];
let currentKeyword = "";
let currentSupplier = "";

let ordersData = [];
let orderKeyword = "";

const PRODUCT_LIMIT = 999999;
const ORDER_LIMIT = 999999;

let visibleColumns = [
  "STT",
  "Sản phẩm",
  "Nhà cung cấp",
  "Số lượng",
  "Xuất",
  "Tồn",
  "Đơn giá VNĐ/ SP"
];

function fixProductText(text){
  if(!text) return "";
  return String(text)
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ,/g, ",")
    .trim();
}

function formatMoneyVN(value){
  const num = Number(String(value || 0).replace(/[^\d]/g,"")) || 0;
  return num.toLocaleString("vi-VN");
}

function parseDecimal(v){
  if(v===null||v===undefined) return "";
  let s=String(v).trim().replace(",", ".");
  let n=parseFloat(s);
  if(isNaN(n)) return v;
  return n;
}

function escapeHTML(str){
  return String(str ?? "")
    .replace(/&/g,"&amp;")
    .replace(/</g,"&lt;")
    .replace(/>/g,"&gt;")
    .replace(/"/g,"&quot;")
    .replace(/'/g,"&#039;");
}

function cellText(value,className="text-1"){
  const text=String(value ?? "");
  return `<div class="${className}" title="${escapeHTML(text)}">${escapeHTML(text)}</div>`;
}

function formatDateDisplay(value){
  if(!value) return "";
  let s=String(value).trim();

  if(/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) return s;

  let d=new Date(s);
  if(!isNaN(d.getTime())){
    return d.toLocaleDateString("vi-VN");
  }

  return s;
}

function updatePreview(){
  const ownerEl = document.getElementById("orderOwner");
  const nameEl = document.getElementById("customerName");
  const phoneEl = document.getElementById("customerPhone");
  const orderStatusEl = document.getElementById("orderStatus");
  const paymentStatusEl = document.getElementById("paymentStatus");
  const shipFeeEl = document.getElementById("shipFee");
  const customerDepositEl = document.getElementById("customerDeposit");
  const provinceSelect = document.getElementById("province");
  const districtSelect = document.getElementById("district");
  const streetEl = document.getElementById("street");

  const owner = ownerEl ? ownerEl.value : "";
  const name = nameEl ? nameEl.value : "";
  const phone = phoneEl ? phoneEl.value : "";
  const orderStatus = orderStatusEl ? orderStatusEl.value : "";
  const paymentStatus = paymentStatusEl ? paymentStatusEl.value : "";
  const shipValue = Number(String(shipFeeEl ? shipFeeEl.value : "0").replace(/[^\d]/g,"")) || 0;
  const depositValue = Number(String(customerDepositEl ? customerDepositEl.value : "0").replace(/[^\d]/g,"")) || 0;
  const street = streetEl ? streetEl.value : "";

  const provinceText =
    provinceSelect && provinceSelect.value && provinceSelect.selectedIndex >= 0
      ? provinceSelect.options[provinceSelect.selectedIndex].text.trim()
      : "";

  const districtText =
    districtSelect && districtSelect.value && districtSelect.selectedIndex >= 0
      ? districtSelect.options[districtSelect.selectedIndex].text.trim()
      : "";

  const address = [street, districtText, provinceText]
    .filter(v => v && v.trim() !== "")
    .join(", ");

  const pvOwner = document.getElementById("pvOwner");
  const pvName = document.getElementById("pvName");
  const pvPhone = document.getElementById("pvPhone");
  const pvAddress = document.getElementById("pvAddress");
  const pvOrderStatus = document.getElementById("pvOrderStatus");
  const pvPaymentStatus = document.getElementById("pvPaymentStatus");
  const pvShipFee = document.getElementById("pvShipFee");
  const pvCustomerDeposit = document.getElementById("pvCustomerDeposit");
  const pvItems = document.getElementById("pvItems");
  const pvTotal = document.getElementById("pvTotal");

  if(pvOwner) pvOwner.innerText = owner;
  if(pvName) pvName.innerText = name;
  if(pvPhone) pvPhone.innerText = phone;
  if(pvAddress) pvAddress.innerText = address;
  if(pvOrderStatus) pvOrderStatus.innerText = orderStatus;
  if(pvPaymentStatus) pvPaymentStatus.innerText = paymentStatus;
  if(pvShipFee) pvShipFee.innerText = formatMoneyVN(shipValue) + "đ";
  if(pvCustomerDeposit) pvCustomerDeposit.innerText = formatMoneyVN(depositValue) + "đ";

let html = "";
let subTotal = 0;

const manualProductNameEl = document.getElementById("manualProductName");
const manualProductPriceEl = document.getElementById("manualProductPrice");

const manualProductName = manualProductNameEl ? manualProductNameEl.value.trim() : "";
const manualProductPrice = Number(
  String(manualProductPriceEl ? manualProductPriceEl.value : "0").replace(/[^\d]/g,"")
) || 0;

cart.forEach(item => {
  const pname = item.product["Sản phẩm"] || "";
  const qty = Number(item.qty) || 0;
  const price = Number(item.price) || 0;
  const sum = qty * price;
  subTotal += sum;

  html += `
    <tr>
      <td>${escapeHTML(pname)}</td>
      <td>${qty}</td>
      <td>${sum.toLocaleString("vi-VN")}đ</td>
    </tr>
  `;
});

/* nếu có nhập tay thì cũng hiện như 1 sản phẩm bình thường */
if(manualProductName && manualProductPrice > 0){
  subTotal += manualProductPrice;

  html += `
    <tr>
      <td>${escapeHTML(manualProductName)}</td>
      <td>1</td>
      <td>${manualProductPrice.toLocaleString("vi-VN")}đ</td>
    </tr>
  `;
}

  if(pvItems) pvItems.innerHTML = html;

  const grandTotal = subTotal + shipValue;
  if(pvTotal) pvTotal.innerText = grandTotal.toLocaleString("vi-VN");
}

function renderInvoiceItems(){
  let html="";
  let total=0;

  cart.forEach((item,index)=>{
    let name=item.product["Sản phẩm"];
    let qty=Number(item.qty);
    let price=item.price;
    let sum=qty*price;

    total+=sum;

    html+=`
    <tr>
      <td>${index+1}</td>
      <td>${escapeHTML(name)}</td>
      <td>${qty}</td>
      <td>${price.toLocaleString("vi-VN")}</td>
      <td>${sum.toLocaleString("vi-VN")}</td>
    </tr>
    `;
  });

  document.getElementById("invoiceItems").innerHTML=html;
  document.getElementById("invoiceTotal").innerText=total.toLocaleString("vi-VN")+" đ";
}

async function confirmSave(printInvoice){
  const result = await Swal.fire({
    title:"Xác nhận lưu đơn",
    text:"Bạn có chắc muốn tạo đơn hàng này?",
    icon:"question",
    showCancelButton:true,
    confirmButtonText:"Lưu đơn",
    cancelButtonText:"Hủy",
    confirmButtonColor:"#28a745",
    cancelButtonColor:"#d33"
  });

  if(result.isConfirmed){
    saveOrder(printInvoice);
  }
}

function buildInvoice(order){
  document.getElementById("invoiceCustomer").innerText = order.name || "";
  document.getElementById("invoicePhone").innerText = order.phone || "";
  document.getElementById("invoiceAddress").innerText = order.address || "";
  document.getElementById("invoiceOwner").innerText = order.owner || "";
  document.getElementById("invoiceDate").innerText = order.date || "";

  let html="";
  let total=0;

  (order.items || []).forEach((item,index)=>{
    let name=item.product["Sản phẩm"]||"";
    let qty=Number(item.qty)||0;
    let price=Number(item.price)||0;
    let sum=qty*price;

    total+=sum;

    html+=`
    <tr>
      <td>${index+1}</td>
      <td>${escapeHTML(name)}</td>
      <td>${qty}</td>
      <td>${price.toLocaleString("vi-VN")}</td>
      <td>${sum.toLocaleString("vi-VN")}</td>
    </tr>
    `;
  });

  document.getElementById("invoiceItems").innerHTML=html;
  document.getElementById("invoiceTotal").innerText=total.toLocaleString("vi-VN")+" đ";
}

async function load(){
  try{
    let res=await fetch(API+"?sheet=products");
    let data=await res.json();

    if(!Array.isArray(data)){
      console.error("Dữ liệu products không hợp lệ",data);
      return;
    }

   products=data.filter(row=>{

  let name=String(row["Sản phẩm"]||"").trim();
  if(!name) return false;

  let ton=parseDecimal(row["Tồn"]);
  ton=Number(ton)||0;

  return ton>0;
});
    if(products.length===0){
      document.getElementById("thead").innerHTML="";
      document.getElementById("table").innerHTML="";
      return;
    }

    headers=Object.keys(products[0]);

    renderHeader();
    loadSuppliers();
    applyFilters();

  }catch(err){
    console.error(err);
  }
}

function renderHeader(){
  let html="<tr>";

  headers.forEach(h=>{
    if(!visibleColumns.includes(h)) return;
    html+=`<th>${escapeHTML(h)}</th>`;
  });

  html+="<th>Thêm</th></tr>";
  document.getElementById("thead").innerHTML=html;
}

function render(data){
  currentViewProducts=data.slice(0,PRODUCT_LIMIT);

  let html="";

  currentViewProducts.forEach((p,index)=>{
    html+="<tr>";

    headers.forEach(h=>{
      if(!visibleColumns.includes(h)) return;

      let value=p[h]||"";
      let cls="text-1";

      if(h==="STT") cls="text-1 w-stt";
      if(h==="Sản phẩm") cls="text-2 w-product";
      if(h==="Nhà cung cấp") cls="text-1 w-supplier";

      if(h==="Số lượng"||h==="Xuất"||h==="Tồn"){
        cls="text-1 w-small";

        let num=parseDecimal(value);
        if(num!==""){
          value=Number(num).toLocaleString("vi-VN",{maximumFractionDigits:2});
        }
      }

      if(h==="Đơn giá VNĐ/ SP") cls="text-1 w-price";

      html+=`<td>${cellText(value,cls)}</td>`;
    });

    html+=`
    <td class="text-center">
      <button class="btn btn-success btn-sm" onclick="addToCartByIndex(${index})">
        Thêm
      </button>
    </td>
    `;

    html+="</tr>";
  });

  document.getElementById("table").innerHTML=html;
}

function applyFilters(){
  let keyword=currentKeyword.toLowerCase().trim();

  let filtered=products.filter(p=>{
    let matchKeyword=keyword===""||
      JSON.stringify(p).toLowerCase().includes(keyword);

    let matchSupplier=currentSupplier===""||
      String(p["Nhà cung cấp"]||"")===currentSupplier;

    return matchKeyword&&matchSupplier;
  });

  render(filtered);
}

function search(k){
  currentKeyword=k||"";
  applyFilters();
}

function loadSuppliers(){
  let set=new Set();

  products.forEach(p=>{
    if(p["Nhà cung cấp"]){
      set.add(p["Nhà cung cấp"]);
    }
  });

  suppliers=[...set];

  let html="<option value=''>Tất cả nhà cung cấp</option>";

  suppliers.forEach(s=>{
    html+=`<option value="${escapeHTML(s)}">${escapeHTML(s)}</option>`;
  });

  document.getElementById("supplierFilter").innerHTML=html;
}

function filterSupplier(name){
  currentSupplier=name||"";
  applyFilters();
}

function addToCartByIndex(index){
  const p=currentViewProducts[index];
  if(!p) return;

  let qty=window.prompt("Nhập số lượng ");
  if(qty===null) return;

  qty=parseFloat(qty);

  if(isNaN(qty)||qty<=0){
    alert("Số lượng không hợp lệ");
    return;
  }

  let price=parseFloat(
    (p["Đơn giá VNĐ/ SP"]||0).toString().replace(/[^\d]/g,"")
  );

  cart.push({
    product:p,
    qty:qty,
    price:price
  });

  renderCart();
}

function renderCart(){
  let html="";

  cart.forEach((c,i)=>{
    html+=`
    <tr>
      <td>${cellText(c.product["Sản phẩm"],"text-2 w-product")}</td>
      <td>${cellText(c.qty,"text-1 w-small")}</td>
      <td>${cellText(c.price.toLocaleString("vi-VN")+" đ","text-1 w-price")}</td>
      <td class="text-center">
        <button class="btn btn-danger btn-sm" onclick="removeCart(${i})">X</button>
      </td>
    </tr>
    `;
  });

  document.getElementById("cart").innerHTML=html;
  updatePreview();
}

function removeCart(i){
  cart.splice(i,1);
  renderCart();
}

async function loadProvinces(){
  const provinceEl=document.getElementById("province");
  const districtEl=document.getElementById("district");

  if(!provinceEl) return;

  provinceEl.innerHTML="<option value=''>Đang tải tỉnh / thành...</option>";
  if(districtEl){
    districtEl.innerHTML="<option value=''>Chọn quận / huyện</option>";
    districtEl.disabled=true;
  }

  try{
    const res=await fetch("https://provinces.open-api.vn/api/?depth=1");
    if(!res.ok) throw new Error("Không tải được tỉnh / thành");
    const data=await res.json();

    let html="<option value=''>Chọn tỉnh / thành</option>";
    data.forEach(p=>{
      html+=`<option value="${p.code}">${p.name}</option>`;
    });

    provinceEl.innerHTML=html;

  }catch(err){
    console.error("Lỗi loadProvinces",err);
    provinceEl.innerHTML="<option value=''>Không tải được tỉnh</option>";
  }
}

async function loadDistricts(code){
  const districtEl=document.getElementById("district");
  if(!districtEl) return;

  if(!code){
    districtEl.innerHTML="<option value=''>Chọn quận / huyện</option>";
    districtEl.disabled=true;
    updatePreview();
    return;
  }

  districtEl.disabled=true;
  districtEl.innerHTML="<option value=''>Đang tải quận / huyện...</option>";

  try{
    const res=await fetch(`https://provinces.open-api.vn/api/p/${Number(code)}?depth=2`);
    if(!res.ok) throw new Error("Không tải được quận / huyện");

    const data=await res.json();

    if(!data || !Array.isArray(data.districts)){
      throw new Error("Dữ liệu quận / huyện không hợp lệ");
    }

    let html="<option value=''>Chọn quận / huyện</option>";

    data.districts.forEach(d=>{
      html+=`<option value="${escapeHTML(d.name)}">${escapeHTML(d.name)}</option>`;
    });

    districtEl.innerHTML=html;
    districtEl.disabled=false;
    updatePreview();

  }catch(err){
    console.error("Lỗi loadDistricts",err);
    districtEl.innerHTML="<option value=''>Không tải được quận</option>";
    districtEl.disabled=true;
  }
}

async function loadOrders(){
  try{
    let res=await fetch(API+"?sheet=orders");
    let data=await res.json();

    if(!Array.isArray(data)){
      console.error("Dữ liệu orders không hợp lệ",data);
      return;
    }

    ordersData=data;
    renderOrders(data);

  }catch(err){
    console.error(err);
  }
}

function renderOrders(data){
  data = data
    .filter(o => {
      let stt = String(o["STT"] || "").trim();
      let sp = String(o["SP"] || "").trim();
      return stt !== "" && sp !== "";
    })
    .reverse()
    .slice(0, ORDER_LIMIT);

  let html = "";

  data.forEach(o => {
    let stt = o["STT"] || "";
    let name = o["Tên + IG"] || "";
    let owner = o["TK nhận đơn"] || "";

    let raw = fixProductText(o["SP"] || "");
    let sp = raw
      .split(/,|\|/)
      .map(s => s.trim())
      .filter(s => s !== "")
      .join("<br>");

    let date = formatDateDisplay(o["Ngày"] || "");
    let phone = o["SĐT"] || "";
    let qty = o["Số lượng"] || "";
    let address = o["Địa chỉ"] || "";

    let orderStatus = o["Tình trạng đơn hàng"] || "";
    let paymentStatus = o["Thanh toán"] || "";
    let shipFee = o["Phí ship"] || "";
    let customerDeposit = o["Khách Cọc"] || "";
    let bill = o["Bill"] || "";

    let shipFeeValue = Number(String(shipFee || 0).replace(/[^\d]/g,""));
    if (isNaN(shipFeeValue)) shipFeeValue = 0;
    let shipFeeText = shipFeeValue > 0 ? shipFeeValue.toLocaleString("vi-VN") + " đ" : "";

    let customerDepositValue = Number(String(customerDeposit || 0).replace(/[^\d]/g,""));
    if (isNaN(customerDepositValue)) customerDepositValue = 0;
    let customerDepositText = customerDepositValue > 0 ? customerDepositValue.toLocaleString("vi-VN") + " đ" : "";

    let billValue = Number(String(bill || 0).replace(/[^\d]/g,""));
    if (isNaN(billValue)) billValue = 0;
    let billText = billValue.toLocaleString("vi-VN") + " đ";

    html += `
    <tr>
      <td class="text-center">
        <input type="checkbox" class="orderCheck" value="${escapeHTML(stt)}">
      </td>
      <td>${cellText(stt,"text-1 w-stt")}</td>
      <td>${cellText(name,"text-2 w-name")}</td>
      <td>${cellText(owner,"text-1 w-supplier")}</td>
      <td><div class="text-2 w-sp">${sp}</div></td>
      <td>${cellText(date,"text-1")}</td>
      <td>${cellText(phone,"text-1 w-phone")}</td>
      <td>${cellText(qty,"text-1 w-small")}</td>
      <td>${cellText(address,"text-2 w-address")}</td>
      <td>${cellText(orderStatus,"text-1")}</td>
      <td>${cellText(paymentStatus,"text-1")}</td>
      <td>${cellText(shipFeeText,"text-1 w-price")}</td>
      <td>${cellText(customerDepositText,"text-1 w-price")}</td>
      <td>${cellText(billText,"text-1 w-price")}</td>
    </tr>
    `;
  });

  document.getElementById("orders").innerHTML = html;
}

function searchOrders(keyword){
  orderKeyword=(keyword||"").toLowerCase().trim();

  if(!Array.isArray(ordersData)) return;

  let filtered=ordersData.filter(o=>{
    let name=String(o["Tên + IG"]||"").toLowerCase();
    return orderKeyword===""||name.includes(orderKeyword);
  });

  renderOrders(filtered);
}

async function saveOrder(printInvoice){
  const saveBtn = document.getElementById("saveBtn");
  const printBtn = document.getElementById("printBtn");

  if(saveBtn){
    saveBtn.innerHTML="⏳ Đang xử lý...";
    saveBtn.disabled=true;
  }

  if(printBtn){
    printBtn.innerHTML="⏳ Đang xử lý...";
    printBtn.disabled=true;
  }

  try{
    const name=document.getElementById("customerName").value.trim();
    const phone=document.getElementById("customerPhone").value.trim();
    const owner=document.getElementById("orderOwner").value.trim();

    const orderStatus=document.getElementById("orderStatus").value.trim();
    const paymentStatus=document.getElementById("paymentStatus").value.trim();
    const shipFee=Number(String(document.getElementById("shipFee").value || "0").replace(/[^\d]/g,"")) || 0;
    const customerDeposit=Number(String(document.getElementById("customerDeposit").value || "0").replace(/[^\d]/g,"")) || 0;
    const note = document.getElementById("customerNote")?.value.trim() || "";
    const manualProductName = document.getElementById("manualProductName")?.value.trim() || "";
    const manualProductPrice = Number(String(document.getElementById("manualProductPrice")?.value || "0").replace(/[^\d]/g,"")) || 0;

    const hasCart = Array.isArray(cart) && cart.length > 0;
    const hasManualProduct = manualProductName !== "" && manualProductPrice > 0;

    if(!hasCart && !hasManualProduct){
      throw new Error("Chưa có sản phẩm trong giỏ hàng hoặc sản phẩm nhập tay");
    }

    const provinceSelect=document.getElementById("province");
    const districtSelect=document.getElementById("district");
    const street=document.getElementById("street").value.trim();

    const provinceText=
      provinceSelect&&provinceSelect.value&&provinceSelect.selectedIndex>=0
        ? provinceSelect.options[provinceSelect.selectedIndex].text.trim()
        : "";

    const districtText=
      districtSelect&&districtSelect.value&&districtSelect.selectedIndex>=0
        ? districtSelect.options[districtSelect.selectedIndex].text.trim()
        : "";

    if(!name||!phone){
      throw new Error("Vui lòng nhập tên khách và số điện thoại");
    }

    if(!orderStatus){
      throw new Error("Vui lòng chọn tình trạng đơn hàng");
    }

    if(!paymentStatus){
      throw new Error("Vui lòng chọn trạng thái thanh toán");
    }

    const address=[street,districtText,provinceText]
      .filter(v=>v&&v.trim()!=="")
      .join(", ");

    if(!address){
      throw new Error("Vui lòng nhập địa chỉ");
    }

 let items=cart.map(i=>({
  product:i.product,
  qty:parseFloat(i.qty)||0,
  price:Number(i.price)||0
}));

/* Nếu chọn 1 sản phẩm có sẵn và nhập giá tiền riêng
   thì giá này chỉ dùng cho đơn này, không sửa giá trong sheet */
if(items.length === 1 && manualProductPrice > 0){
  items[0].price = manualProductPrice;
}

/* Nếu không chọn sản phẩm trong kho mà nhập tay tên + giá */
if(items.length === 0 && hasManualProduct){
  items = [{
    product: { "Sản phẩm": manualProductName },
    qty: 1,
    price: manualProductPrice
  }];
}

    if(items.length === 0 && hasManualProduct){
      items = [{
        product: { "Sản phẩm": manualProductName },
        qty: 1,
        price: manualProductPrice
      }];
    }
if(items.length > 1 && manualProductPrice > 0){
  throw new Error("Chỉ được nhập giá tiền riêng khi đơn có 1 sản phẩm. Nếu có nhiều sản phẩm, vui lòng không nhập ô giá tiền.");
}
    const order={
      customer:name,
      owner:owner,
      phone:phone,
      address:address,
      orderStatus:orderStatus,
      paymentStatus:paymentStatus,
      shipFee:shipFee,
      customerDeposit:customerDeposit,
      note:note,
      manualProductName:manualProductName,
      manualProductPrice:manualProductPrice,
      items:items
    };

    const res=await fetch(API,{
      method:"POST",
      headers:{
        "Content-Type":"application/x-www-form-urlencoded"
      },
      body:"data="+encodeURIComponent(JSON.stringify(order))
    });

    const result = await res.json();

    if(result.status !== "success"){
      throw new Error(result.message || "Lỗi khi lưu đơn");
    }

    await Swal.fire({
      title:"Lưu đơn thành công",
      text:"Đơn hàng đã được tạo và lưu vào hệ thống",
      icon:"success",
      confirmButtonText:"OK",
      confirmButtonColor:"#28a745"
    });

    buildInvoice({
      name:name,
      phone:phone,
      owner:owner,
      address:address,
      date:new Date().toLocaleString("vi-VN"),
      items:items
    });

    let invoice=document.getElementById("printInvoice");
    if(invoice){
      invoice.style.display="block";
    }

    if(printInvoice){
      setTimeout(()=>{
        window.print();
      },300);
    }

    cart=[];
    renderCart();

    document.getElementById("customerName").value="";
    document.getElementById("customerPhone").value="";
    document.getElementById("street").value="";
    document.getElementById("orderStatus").value="";
    document.getElementById("paymentStatus").value="";
    document.getElementById("shipFee").value="0";
    document.getElementById("customerDeposit").value="0";
    document.getElementById("customerNote").value="";
    document.getElementById("manualProductName").value="";
    document.getElementById("manualProductPrice").value="0";

    if(document.getElementById("province")) document.getElementById("province").value="";
    if(document.getElementById("district")){
      document.getElementById("district").innerHTML="<option value=''>Chọn quận / huyện</option>";
      document.getElementById("district").disabled=true;
    }

    updatePreview();
    await loadOrders();
    await load();

  }catch(err){
    console.error(err);
    Swal.fire({
      icon:"error",
      title:"Lỗi khi lưu đơn",
      text: err.message || "Không thể lưu đơn"
    });
  }finally{
    if(saveBtn){
      saveBtn.innerHTML="Lưu đơn hàng";
      saveBtn.disabled=false;
    }

    if(printBtn){
      printBtn.innerHTML="Lưu & In hóa đơn";
      printBtn.disabled=false;
    }
  }
}

function toggleAllOrders(master){
  document.querySelectorAll(".orderCheck").forEach(cb=>{
    cb.checked = master.checked;
  });
}

async function deleteSelectedOrders(){
  let checked = [...document.querySelectorAll(".orderCheck:checked")];

  if(checked.length===0){
    Swal.fire({
      icon:"warning",
      title:"Chưa chọn đơn nào"
    });
    return;
  }

  let ids = checked.map(c=>c.value);

  const confirm = await Swal.fire({
    title:"Xóa đơn hàng?",
    text:"Bạn chắc chắn muốn xóa các đơn đã chọn?",
    icon:"warning",
    showCancelButton:true,
    confirmButtonText:"Xóa",
    cancelButtonText:"Hủy",
    confirmButtonColor:"#d33"
  });

  if(!confirm.isConfirmed) return;

  try{
    const res = await fetch(API,{
      method:"POST",
      headers:{
        "Content-Type":"application/x-www-form-urlencoded"
      },
      body:"deleteOrders="+encodeURIComponent(JSON.stringify(ids))
    });

    const result = await res.json();

    if(result.status !== "deleted"){
      throw new Error(result.message || "Xóa đơn thất bại");
    }

    Swal.fire({
      icon:"success",
      title:"Đã xóa đơn"
    });

    loadOrders();

  }catch(err){
    console.error(err);

    Swal.fire({
      icon:"error",
      title:"Lỗi khi xóa đơn",
      text: err.message || "Không thể xóa đơn"
    });
  }
}

window.addEventListener("DOMContentLoaded",()=>{
  load();
  loadOrders();
  loadProvinces();

  document.getElementById("orderStatus")?.addEventListener("change", updatePreview);
  document.getElementById("paymentStatus")?.addEventListener("change", updatePreview);
  document.getElementById("shipFee")?.addEventListener("input", updatePreview);
  document.getElementById("customerDeposit")?.addEventListener("input", updatePreview);
  document.getElementById("customerName")?.addEventListener("input", updatePreview);
  document.getElementById("customerPhone")?.addEventListener("input", updatePreview);
  document.getElementById("street")?.addEventListener("input", updatePreview);
  document.getElementById("orderOwner")?.addEventListener("change", updatePreview);
  document.getElementById("province")?.addEventListener("change", updatePreview);
  document.getElementById("district")?.addEventListener("change", updatePreview);
  document.getElementById("manualProductName")?.addEventListener("input", updatePreview);
  document.getElementById("manualProductPrice")?.addEventListener("input", updatePreview);
  updatePreview();
});