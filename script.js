// ===================================
// KONFIGURASI SUPABASE
// ===================================

const SUPABASE_URL = "MASUKKAN_PROJECT_URL";
const SUPABASE_KEY = "MASUKKAN_ANON_PUBLIC_KEY";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

// ===================================
// DATA WEBSITE
// ===================================

let products = [];
let cart = JSON.parse(localStorage.getItem("shopku_cart") || "[]");

const rupiah = (number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(number);
};

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// ===================================
// MENGAMBIL PRODUK DARI SUPABASE
// ===================================

async function loadProducts() {
  const container = document.getElementById("products");

  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    container.innerHTML = "<p>Gagal memuat produk. Periksa koneksi Supabase.</p>";
    console.error(error);
    return;
  }

  products = data || [];
  renderProducts(products);
}

// ===================================
// MENAMPILKAN PRODUK
// ===================================

function renderProducts(data) {
  const container = document.getElementById("products");

  if (!data.length) {
    container.innerHTML = "<p>Produk tidak ditemukan.</p>";
    return;
  }

  container.innerHTML = data.map(product => `
    <div class="product-card">
      <img
        src="${escapeHTML(product.image || "")}"
        alt="${escapeHTML(product.name)}"
        onerror="this.src='https://placehold.co/500x350?text=Produk'"
      >

      <div class="product-info">
        <h3>${escapeHTML(product.name)}</h3>

        <p>${escapeHTML(product.description)}</p>

        <div class="price">
          ${rupiah(Number(product.price))}
        </div>

        <button
          class="add-button"
          onclick="addToCart(${Number(product.id)})"
        >
          + Keranjang
        </button>
      </div>
    </div>
  `).join("");
}

// ===================================
// PENCARIAN PRODUK
// ===================================

document.getElementById("search").addEventListener("input", function() {
  const keyword = this.value.toLowerCase();

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(keyword)
  );

  renderProducts(filtered);
});

// ===================================
// KERANJANG BELANJA
// ===================================

function saveCart() {
  localStorage.setItem("shopku_cart", JSON.stringify(cart));
  renderCart();
}

function addToCart(id) {
  const product = products.find(p => Number(p.id) === id);

  if (!product) return;

  const existing = cart.find(item => Number(item.id) === id);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: Number(product.price),
      image: product.image,
      quantity: 1
    });
  }

  saveCart();
  alert("Produk berhasil ditambahkan!");
}

function changeQuantity(id, amount) {
  const item = cart.find(p => Number(p.id) === id);

  if (!item) return;

  item.quantity += amount;

  if (item.quantity <= 0) {
    cart = cart.filter(p => Number(p.id) !== id);
  }

  saveCart();
}

function renderCart() {
  const container = document.getElementById("cart-items");

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const count = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  document.getElementById("cart-count").textContent = count;
  document.getElementById("cart-total").textContent = rupiah(total);

  if (cart.length === 0) {
    container.innerHTML = "<p>Keranjang masih kosong.</p>";
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div>
        <h4>${escapeHTML(item.name)}</h4>
        <p>${rupiah(item.price)}</p>

        <div class="quantity">
          <button onclick="changeQuantity(${Number(item.id)}, -1)">-</button>
          ${item.quantity}
          <button onclick="changeQuantity(${Number(item.id)}, 1)">+</button>
        </div>
      </div>

      <strong>
        ${rupiah(item.price * item.quantity)}
      </strong>
    </div>
  `).join("");
}

function toggleCart() {
  document.getElementById("cart-panel").classList.toggle("active");
  document.getElementById("cart-overlay").classList.toggle("active");
}

// ===================================
// CHECKOUT
// ===================================

function showCheckout() {
  if (cart.length === 0) {
    alert("Keranjang masih kosong!");
    return;
  }

  document.getElementById("cart-panel").classList.remove("active");
  document.getElementById("cart-overlay").classList.remove("active");

  document.getElementById("checkout-section").classList.add("active");
}

function hideCheckout() {
  document.getElementById("checkout-section").classList.remove("active");
}

// ===================================
// SIMPAN PESANAN KE SUPABASE
// ===================================

document.getElementById("checkout-form").addEventListener(
  "submit",
  async function(event) {
    event.preventDefault();

    if (cart.length === 0) {
      alert("Keranjang masih kosong!");
      return;
    }

    const button = document.getElementById("submit-order");
    button.disabled = true;
    button.textContent = "Memproses...";

    try {
      const name = document.getElementById("customer-name").value.trim();
      const phone = document.getElementById("customer-phone").value.trim();
      const address = document.getElementById("customer-address").value.trim();

      if (!name || !phone || !address) {
        throw new Error("Semua data harus diisi.");
      }

      // Ambil harga terbaru dari database
      const ids = cart.map(item => item.id);

      const { data: currentProducts, error: productError } =
        await supabaseClient
          .from("products")
          .select("id, name, price")
          .in("id", ids);

      if (productError) throw productError;

      if (!currentProducts || currentProducts.length !== cart.length) {
        throw new Error("Ada produk yang sudah tidak tersedia.");
      }

      const orderItems = cart.map(item => {
        const current = currentProducts.find(
          p => Number(p.id) === Number(item.id)
        );

        if (!current) {
          throw new Error("Produk tidak ditemukan.");
        }

        return {
          product_id: current.id,
          name: current.name,
          price: Number(current.price),
          quantity: item.quantity
        };
      });

      const total = orderItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      const { error } = await supabaseClient
        .from("orders")
        .insert([{
          customer_name: name,
          phone: phone,
          address: address,
          items: orderItems,
          total: total
        }]);

      if (error) throw error;

      alert(
        "Pesanan berhasil dibuat!\nTotal: " + rupiah(total)
      );

      cart = [];
      saveCart();

      document.getElementById("checkout-form").reset();
      hideCheckout();

    } catch (error) {
      console.error(error);
      alert("Gagal membuat pesanan: " + error.message);

    } finally {
      button.disabled = false;
      button.textContent = "Buat Pesanan";
    }
  }
);

// ===================================
// JALANKAN WEBSITE
// ===================================

renderCart();
loadProducts();
