import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Pill,
  CreditCard,
  Banknote,
  X,
  CheckCircle,
  LoaderCircle,
  RefreshCw,
  Package,
  User,
  Tag,
  Users,
  Wallet,
  Phone,
  AlertCircle,
  Pencil,
} from "lucide-react";

const MEDICINES_API =
  "https://rajputmedicalpos-backend.vercel.app/api/medicines";
const SALES_API =
  "https://rajputmedicalpos-backend.vercel.app/api/sales";
const CUSTOMERS_API =
  "https://rajputmedicalpos-backend.vercel.app/api/customers";

const formatPrice = (amount) =>
  `Rs. ${Number(amount || 0).toLocaleString("en-PK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const getTabletPrice = (medicine) =>
  Number(medicine.tabletPrice) > 0
    ? Number(medicine.tabletPrice)
    : Number(medicine.price || 0);

const getPurchaseTabletPrice = (medicine) =>
  Number(medicine.purchasePrice || 0);

const getTabletsPerStrip = (medicine) =>
  Math.max(1, Number(medicine.tabletsPerStrip) || 10);

const getStripPrice = (medicine) => {
  const tabletPrice = getTabletPrice(medicine);

  return Number(medicine.stripPrice) > 0
    ? Number(medicine.stripPrice)
    : tabletPrice * getTabletsPerStrip(medicine);
};

const MedicineImage = ({ src, size = "normal" }) => {
  const [imageError, setImageError] = useState(false);

  const dimensions =
    size === "small" ? "h-11 w-11" : "h-16 w-16";

  if (!src || imageError) {
    return (
      <div
        className={`${dimensions} flex shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700`}
      >
        <Pill size={size === "small" ? 20 : 27} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="Medicine"
      onError={() => setImageError(true)}
      className={`${dimensions} shrink-0 rounded-xl border border-gray-100 object-cover`}
    />
  );
};

export default function Sales() {
  const [medicines, setMedicines] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [customerSearch, setCustomerSearch] = useState("");
  const [showCustomerResults, setShowCustomerResults] =
    useState(false);

  const [discount, setDiscount] = useState(0);

  // Doctor fee and charity
  const [doctorPracticeFee, setDoctorPracticeFee] =
    useState(0);
  const [charityDonation, setCharityDonation] =
    useState(0);

  const [customerId, setCustomerId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paidAmount, setPaidAmount] = useState("");

  const [showReceipt, setShowReceipt] = useState(false);
  const [completedSale, setCompletedSale] = useState(null);

  const [loadingMedicines, setLoadingMedicines] =
    useState(true);
  const [loadingCustomers, setLoadingCustomers] =
    useState(true);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  // FETCH MEDICINES
  const fetchMedicines = async () => {
    try {
      setLoadingMedicines(true);

      const response = await fetch(MEDICINES_API);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Medicines load nahi ho sakin."
        );
      }

      const medicineList = Array.isArray(result)
        ? result
        : result.medicines || result.data || [];

      setMedicines(medicineList);
    } catch (err) {
      setError(
        err.message || "Medicines API connection failed."
      );
    } finally {
      setLoadingMedicines(false);
    }
  };

  // FETCH CUSTOMERS
  const fetchCustomers = async () => {
    try {
      setLoadingCustomers(true);

      const response = await fetch(CUSTOMERS_API);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Customers load nahi ho sake."
        );
      }

      setCustomers(
        Array.isArray(result)
          ? result
          : result.customers || result.data || []
      );
    } catch (err) {
      console.error("Customers load error:", err);
    } finally {
      setLoadingCustomers(false);
    }
  };

  // INITIAL LOAD + AUTO REFRESH
  useEffect(() => {
    fetchMedicines();
    fetchCustomers();

    const handleWindowFocus = () => {
      fetchMedicines();
      fetchCustomers();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        fetchMedicines();
        fetchCustomers();
      }
    };

    window.addEventListener("focus", handleWindowFocus);

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.removeEventListener(
        "focus",
        handleWindowFocus
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, []);

  // CATEGORIES
  const categories = useMemo(() => {
    const unique = [
      ...new Set(
        medicines
          .map((item) => item.category)
          .filter(Boolean)
      ),
    ];

    return ["All", ...unique];
  }, [medicines]);

  // MEDICINE SEARCH
  const filteredMedicines = useMemo(() => {
    return medicines.filter((medicine) => {
      const text = search.toLowerCase();

      const matchesSearch =
        medicine.name?.toLowerCase().includes(text) ||
        medicine.genericName?.toLowerCase().includes(text) ||
        medicine.manufacturer?.toLowerCase().includes(text) ||
        medicine.barcode?.toLowerCase().includes(text);

      return (
        matchesSearch &&
        (category === "All" ||
          medicine.category === category) &&
        medicine.status !== "Inactive"
      );
    });
  }, [medicines, search, category]);

  // CUSTOMER SEARCH
  const filteredCustomers = useMemo(() => {
    const text = customerSearch.trim().toLowerCase();

    if (!text) return customers.slice(0, 8);

    return customers
      .filter((customer) => {
        const name = String(customer.name || "").toLowerCase();
        const phone = String(customer.phone || "").toLowerCase();

        return name.includes(text) || phone.includes(text);
      })
      .slice(0, 10);
  }, [customers, customerSearch]);

  const selectedCustomer = customers.find(
    (item) => item._id === customerId
  );

  const selectCustomer = (customer) => {
    setCustomerId(customer._id);
    setCustomerName(customer.name || "");
    setCustomerPhone(customer.phone || "");
    setCustomerSearch(customer.name || "");
    setShowCustomerResults(false);
  };

  const clearCustomer = () => {
    setCustomerId("");
    setCustomerName("");
    setCustomerPhone("");
    setCustomerSearch("");
    setShowCustomerResults(false);
  };

  const handleCustomerSearchChange = (value) => {
    setCustomerSearch(value);
    setCustomerId("");
    setCustomerName(value);
    setShowCustomerResults(true);
  };

  // BILL CALCULATIONS
  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      ),
    [cart]
  );

  const discountAmount = Math.min(
    subtotal,
    Math.max(0, Number(discount) || 0)
  );

  const doctorFeeAmount = Math.max(
    0,
    Number(doctorPracticeFee) || 0
  );

  // Charity medicine bill ko cover karegi, extra charge nahi banegi.
  // Charity sirf discount ke baad medicine amount tak apply hogi.
  const charityAmount = Math.max(
    0,
    Number(charityDonation) || 0
  );

  const medicineAmountAfterDiscount = Math.max(
    0,
    subtotal - discountAmount
  );

  const charityAppliedAmount = Math.min(
    charityAmount,
    medicineAmountAfterDiscount
  );

  const total = Math.max(
    0,
    medicineAmountAfterDiscount -
      charityAppliedAmount +
      doctorFeeAmount
  );

  const totalItems = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const totalTablets = cart.reduce(
    (sum, item) =>
      sum + item.quantity * item.tabletsPerUnit,
    0
  );

  const totalPurchaseCost = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + item.purchasePrice * item.quantity,
        0
      ),
    [cart]
  );

  // Doctor fee aur charity medicine profit nahi hain.
  const estimatedProfitLoss =
    subtotal - discountAmount - totalPurchaseCost;

  const hasMissingPurchasePrice = cart.some(
    (item) => item.purchaseTabletPrice <= 0
  );

  const actualPaidAmount = useMemo(() => {
    if (
      paymentMethod === "Cash" ||
      paymentMethod === "Card"
    ) {
      return total;
    }

    if (paymentMethod === "Udhar") {
      return 0;
    }

    return Math.min(
      total,
      Math.max(0, Number(paidAmount) || 0)
    );
  }, [paymentMethod, total, paidAmount]);

  const remainingBalance = Math.max(
    0,
    Number((total - actualPaidAmount).toFixed(2))
  );

  const paymentOptions = [
    { value: "Cash", label: "Cash", icon: Banknote },
    { value: "Card", label: "Card", icon: CreditCard },
    { value: "Udhar", label: "Udhar", icon: Wallet },
    { value: "Partial", label: "Partial", icon: Wallet },
  ];

  // ADD MEDICINE TO CART
  const addToCart = (medicine, unit = "tablet") => {
    const stock = Number(medicine.stock || 0);
    const tabletsPerStrip = getTabletsPerStrip(medicine);

    const tabletsPerUnit =
      unit === "strip" ? tabletsPerStrip : 1;

    const tabletPrice = getTabletPrice(medicine);

    const unitPrice =
      unit === "strip"
        ? getStripPrice(medicine)
        : tabletPrice;

    const purchaseTabletPrice =
      getPurchaseTabletPrice(medicine);

    const purchaseUnitPrice =
      purchaseTabletPrice * tabletsPerUnit;

    if (loading || stock <= 0) return;

    if (stock < tabletsPerUnit) {
      setError(
        unit === "strip"
          ? `Full strip available nahi. Stock ${stock} tablets hai.`
          : "Medicine stock mein available nahi."
      );
      return;
    }

    const existingMedicineLine = cart.find(
      (item) => item.medicineId === medicine._id
    );

    if (
      existingMedicineLine &&
      existingMedicineLine.unit !== unit
    ) {
      setError(
        `${medicine.name} pehle ${existingMedicineLine.unitLabel} mein add hai.`
      );
      return;
    }

    setError("");

    const cartId = `${medicine._id}-${unit}`;

    setCart((previous) => {
      const existing = previous.find(
        (item) => item.id === cartId
      );

      const alreadyReservedTablets = previous
        .filter((item) => item.medicineId === medicine._id)
        .reduce(
          (sum, item) =>
            sum + item.quantity * item.tabletsPerUnit,
          0
        );

      if (
        alreadyReservedTablets + tabletsPerUnit >
        stock
      ) {
        setError(
          "Available stock se zyada quantity add nahi kar sakte."
        );
        return previous;
      }

      if (existing) {
        return previous.map((item) =>
          item.id === cartId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...previous,
        {
          id: cartId,
          medicineId: medicine._id,
          name: medicine.name,
          category: medicine.category,
          image: medicine.image || "",
          unit,
          unitLabel: unit === "strip" ? "Strip" : "Tablet",
          price: unitPrice,
          originalPrice: unitPrice,
          tabletPrice,
          purchasePrice: purchaseUnitPrice,
          purchaseTabletPrice,
          tabletsPerUnit,
          stock,
          quantity: 1,
        },
      ];
    });
  };

  // UPDATE QUANTITY
  const updateQuantity = (id, amount) => {
    setCart((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;

        const quantity = item.quantity + amount;

        const reservedByOtherLines = previous
          .filter(
            (cartItem) =>
              cartItem.medicineId === item.medicineId &&
              cartItem.id !== item.id
          )
          .reduce(
            (sum, cartItem) =>
              sum +
              cartItem.quantity * cartItem.tabletsPerUnit,
            0
          );

        if (
          quantity < 1 ||
          reservedByOtherLines +
            quantity * item.tabletsPerUnit >
            item.stock
        ) {
          return item;
        }

        return { ...item, quantity };
      })
    );
  };

  // CUSTOM SELLING PRICE
  const updateItemPrice = (id, value) => {
    const newPrice = Number(value);

    setCart((previous) =>
      previous.map((item) => {
        if (item.id !== id) return item;

        return {
          ...item,
          price:
            value === ""
              ? 0
              : Math.max(
                  0,
                  Number.isFinite(newPrice) ? newPrice : 0
                ),
        };
      })
    );
  };

  const resetItemPrice = (id) => {
    setCart((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, price: item.originalPrice }
          : item
      )
    );
  };

  const removeFromCart = (id) => {
    setCart((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  // CHECKOUT
  const handleCheckout = async () => {
    if (!cart.length) {
      setError("Please add medicines to cart first.");
      return;
    }

    if (loading) return;

    if (hasMissingPurchasePrice) {
      setError(
        "Kisi medicine ka purchase price zero hai. Pehle purchase price update karein."
      );
      return;
    }

    if (
      cart.some(
        (item) =>
          !Number.isFinite(Number(item.price)) ||
          Number(item.price) <= 0
      )
    ) {
      setError(
        "Medicine ki selling price zero se zyada honi chahiye."
      );
      return;
    }

    const requiresCustomer =
      paymentMethod === "Udhar" ||
      paymentMethod === "Partial";

    if (requiresCustomer && !customerName.trim()) {
      setError(
        "Udhar ya Partial sale ke liye customer ka naam zaroori hai."
      );
      return;
    }

    if (requiresCustomer && !customerPhone.trim()) {
      setError(
        "Udhar ya Partial sale ke liye customer ka mobile number zaroori hai."
      );
      return;
    }

    if (
      paymentMethod === "Partial" &&
      (Number(paidAmount) <= 0 ||
        Number(paidAmount) >= total)
    ) {
      setError(
        "Partial payment total se kam aur zero se zyada honi chahiye."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      const saleData = {
        customer: customerName.trim() || "Walk-in Customer",

        ...(customerPhone.trim()
          ? { customerPhone: customerPhone.trim() }
          : {}),

        items: cart.map((item) => ({
          medicine: item.medicineId,
          name: item.name,
          quantity: Number(
            item.quantity * item.tabletsPerUnit
          ),
          price: Number(
            item.price / item.tabletsPerUnit
          ),
        })),

        discount: Number(discountAmount),

        // New fields
        doctorPracticeFee: Number(doctorFeeAmount),
        // Backend ko sirf actual applied charity support bhejein.
        charityDonation: Number(charityAppliedAmount),
        charityAppliedAmount: Number(charityAppliedAmount),
        total: Number(total),

        payment: paymentMethod,
        paidAmount: Number(actualPaidAmount),
      };

      const response = await fetch(SALES_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(saleData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message ||
            result.error ||
            "Sale could not be completed."
        );
      }

      const savedSale =
        result.data || result.sale || result;

      setCompletedSale(savedSale);
      setShowReceipt(true);

      await Promise.all([
        fetchMedicines(),
        fetchCustomers(),
      ]);
    } catch (err) {
      setError(err.message || "Sale save nahi ho saki.");
    } finally {
      setLoading(false);
    }
  };

  // RESET AFTER SALE
  const finishSale = () => {
    setCart([]);
    clearCustomer();
    setDiscount(0);
    setDoctorPracticeFee(0);
    setCharityDonation(0);
    setPaymentMethod("Cash");
    setPaidAmount("");
    setCompletedSale(null);
    setShowReceipt(false);
    setError("");

    fetchMedicines();
    fetchCustomers();
  };

  // RECEIPT DATA
  const receiptInvoice =
    completedSale?.invoice ||
    completedSale?._id ||
    "Sale";

  const receiptItems = completedSale?.items || [];

  const receiptDate = completedSale?.createdAt
    ? new Date(completedSale.createdAt).toLocaleString()
    : new Date().toLocaleString();

  const receiptSubtotal =
    completedSale?.subtotal ?? subtotal;

  const receiptDiscount =
    completedSale?.discount ?? discountAmount;

  const receiptDoctorFee =
    completedSale?.doctorPracticeFee ?? doctorFeeAmount;

  const receiptCharity =
    completedSale?.charityAppliedAmount ??
    completedSale?.charityDonation ??
    charityAppliedAmount;

  const receiptTotal =
    completedSale?.total ?? total;

  const receiptPayment =
    completedSale?.payment || paymentMethod;

  const receiptCustomer =
    completedSale?.customer ||
    customerName ||
    "Walk-in Customer";

  const receiptPhone =
    completedSale?.customerPhone || customerPhone;

  const receiptPaid =
    completedSale?.paidAmount ?? actualPaidAmount;

  const receiptRemaining =
    completedSale?.remainingBalance ??
    Math.max(0, receiptTotal - receiptPaid);

  const receiptCost =
    completedSale?.totalCost ?? totalPurchaseCost;

  const receiptProfit =
    completedSale?.profit ??
    receiptSubtotal -
      receiptDiscount -
      receiptCost;  return (
    <div className="w-full bg-[#f4f7f6] font-[Arial]">
      {/* HEADER */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[2px] text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Pharmacy Management
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-gray-900">
            Point of Sale
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Create bills and manage medicine sales.
          </p>
        </div>

        <button
          onClick={() =>
            Promise.all([fetchMedicines(), fetchCustomers()])
          }
          disabled={loadingMedicines || loadingCustomers || loading}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:border-emerald-300 hover:text-emerald-700 disabled:opacity-50"
        >
          <RefreshCw size={17} />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span className="flex items-center gap-2">
            <AlertCircle size={17} />
            {error}
          </span>

          <button onClick={() => setError("")}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATS */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Package size={23} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Available Medicines
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {medicines.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <ShoppingCart size={23} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Cart Items
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {totalItems}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <Banknote size={23} />
          </div>
          <div>
            <p className="text-xs font-medium text-gray-500">
              Current Bill
            </p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {formatPrice(total)}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_390px]">
        {/* MEDICINE INVENTORY */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Medicine Inventory
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Search and add products to your bill
                </p>
              </div>

              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Pill size={23} />
              </div>
            </div>

            <div className="relative">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
                size={19}
              />
              <input
                type="text"
                placeholder="Search medicine, generic name, barcode..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3.5 pl-12 pr-4 text-sm outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-50"
              />
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {categories.map((item) => (
                <button
                  key={item}
                  onClick={() => setCategory(item)}
                  className={`whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    category === item
                      ? "bg-[#153b35] text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="p-5 sm:p-6">
            {loadingMedicines ? (
              <div className="flex flex-col items-center py-16 text-gray-400">
                <LoaderCircle
                  size={32}
                  className="mb-3 animate-spin text-emerald-600"
                />
                <p className="text-sm">Loading inventory...</p>
              </div>
            ) : filteredMedicines.length ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {filteredMedicines.map((medicine) => {
                  const stock = Number(medicine.stock || 0);
                  const tabletsPerStrip =
                    getTabletsPerStrip(medicine);
                  const tabletPrice = getTabletPrice(medicine);
                  const stripPrice = getStripPrice(medicine);

                  const tabletInCart = cart.find(
                    (item) =>
                      item.medicineId === medicine._id &&
                      item.unit === "tablet"
                  );

                  const stripInCart = cart.find(
                    (item) =>
                      item.medicineId === medicine._id &&
                      item.unit === "strip"
                  );

                  const reservedStock = cart
                    .filter(
                      (item) =>
                        item.medicineId === medicine._id
                    )
                    .reduce(
                      (sum, item) =>
                        sum +
                        item.quantity * item.tabletsPerUnit,
                      0
                    );

                  const remainingStock = Math.max(
                    0,
                    stock - reservedStock
                  );

                  const lowStock =
                    stock <= Number(medicine.minStock ?? 10);

                  const purchasePrice =
                    getPurchaseTabletPrice(medicine);

                  return (
                    <article
                      key={medicine._id}
                      className="group rounded-xl border border-gray-200 bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-lg"
                    >
                      <div className="flex items-center gap-3">
                        <MedicineImage src={medicine.image} />

                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-sm font-bold text-gray-900">
                            {medicine.name}
                          </h3>
                          <p className="mt-1 truncate text-xs text-gray-500">
                            {medicine.genericName ||
                              medicine.category ||
                              "Medicine"}
                          </p>
                          <p className="mt-1 truncate text-[11px] text-gray-400">
                            {medicine.manufacturer ||
                              "No manufacturer"}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 space-y-2 border-t border-gray-100 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            Tablet selling price
                          </span>
                          <span className="text-sm font-bold text-[#153b35]">
                            {formatPrice(tabletPrice)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            Strip ({tabletsPerStrip} tablets)
                          </span>
                          <span className="text-sm font-bold text-[#153b35]">
                            {formatPrice(stripPrice)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            Purchase / tablet
                          </span>
                          <span className="text-xs font-semibold text-gray-600">
                            {formatPrice(purchasePrice)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-xs text-gray-500">
                            Available stock
                          </span>
                          <span
                            className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              stock <= 0
                                ? "bg-red-50 text-red-600"
                                : lowStock
                                ? "bg-orange-50 text-orange-700"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {stock} tablets
                          </span>
                        </div>

                        {reservedStock > 0 && (
                          <p className="text-right text-[11px] text-blue-600">
                            {remainingStock} tablets remaining for this bill
                          </p>
                        )}

                        {purchasePrice <= 0 && (
                          <p className="rounded-lg bg-orange-50 px-2 py-1.5 text-[11px] font-medium text-orange-700">
                            Purchase price missing. Sale checkout will be blocked.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <button
                          onClick={() =>
                            addToCart(medicine, "tablet")
                          }
                          disabled={loading || remainingStock < 1}
                          className="flex flex-col items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <span>+ Tablet</span>
                          <span className="mt-1 text-[10px] font-medium">
                            {formatPrice(tabletPrice)}
                          </span>
                          {tabletInCart && (
                            <span className="mt-1 text-[10px]">
                              Added: {tabletInCart.quantity}
                            </span>
                          )}
                        </button>

                        <button
                          onClick={() =>
                            addToCart(medicine, "strip")
                          }
                          disabled={
                            loading ||
                            remainingStock < tabletsPerStrip
                          }
                          className="flex flex-col items-center justify-center rounded-lg bg-[#153b35] px-2 py-2.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <span>+ Full Strip</span>
                          <span className="mt-1 text-[10px] font-medium text-emerald-100">
                            {formatPrice(stripPrice)}
                          </span>
                          <span className="mt-1 text-[10px] font-medium text-emerald-100">
                            {tabletsPerStrip} tablets
                          </span>
                          {stripInCart && (
                            <span className="mt-1 text-[10px]">
                              Added: {stripInCart.quantity}
                            </span>
                          )}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center py-16 text-center">
                <Search
                  size={25}
                  className="mb-3 text-gray-400"
                />
                <p className="font-semibold text-gray-700">
                  No medicines found
                </p>
                <p className="mt-1 text-sm text-gray-400">
                  Try another search or category.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* CHECKOUT */}
        <aside className="overflow-visible rounded-2xl border border-gray-100 bg-white shadow-sm xl:sticky xl:top-5">
          <div className="rounded-t-2xl bg-[#153b35] p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
                  Checkout
                </p>
                <h2 className="mt-1 text-xl font-bold">
                  Current Bill
                </h2>
              </div>
              <ShoppingCart size={25} />
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-4 text-sm">
              <span className="text-emerald-100">
                Cart units / tablets
              </span>
              <span className="rounded-lg bg-white/10 px-3 py-1 font-bold">
                {totalItems} / {totalTablets}
              </span>
            </div>
          </div>

          <div className="p-5">
            {/* CUSTOMER */}
            <div className="mb-5">
              <div className="mb-3 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                  <Users size={15} />
                  Customer Details
                </label>

                <button
                  onClick={fetchCustomers}
                  disabled={loadingCustomers || loading}
                  className="flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-900 disabled:opacity-50"
                >
                  <RefreshCw
                    size={13}
                    className={
                      loadingCustomers ? "animate-spin" : ""
                    }
                  />
                  Refresh
                </button>
              </div>

              <div className="relative">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) =>
                    handleCustomerSearchChange(e.target.value)
                  }
                  onFocus={() => setShowCustomerResults(true)}
                  onBlur={() =>
                    setTimeout(
                      () => setShowCustomerResults(false),
                      150
                    )
                  }
                  disabled={loading}
                  placeholder="Search existing customer..."
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-10 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                />

                {customerSearch && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={clearCustomer}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500"
                  >
                    <X size={16} />
                  </button>
                )}

                {showCustomerResults && (
                  <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-xl">
                    {loadingCustomers ? (
                      <p className="p-4 text-center text-xs text-gray-500">
                        Loading customers...
                      </p>
                    ) : filteredCustomers.length ? (
                      filteredCustomers.map((customer) => (
                        <button
                          key={customer._id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => selectCustomer(customer)}
                          className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left transition last:border-0 hover:bg-emerald-50"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                            <User size={17} />
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-gray-800">
                              {customer.name}
                            </span>
                            <span className="mt-1 block text-xs text-gray-500">
                              {customer.phone}
                            </span>
                          </span>

                          <span className="text-[10px] font-semibold text-emerald-700">
                            Select
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="p-4 text-center text-xs text-gray-500">
                        No matching customer.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {selectedCustomer && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-2 text-xs">
                  <span className="font-semibold text-emerald-800">
                    Existing customer selected
                  </span>
                  <button
                    onClick={clearCustomer}
                    className="font-bold text-red-500 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              )}

              <div className="mt-3">
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                  Customer Name (Optional for Cash/Card)
                </label>
                <div className="relative">
                  <User
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      setCustomerId("");
                      setCustomerSearch(e.target.value);
                    }}
                    disabled={loading}
                    placeholder="Walk-in customer / name"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                  Phone Number (Optional for Cash/Card)
                </label>
                <div className="relative">
                  <Phone
                    size={16}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => {
                      setCustomerPhone(e.target.value);
                      setCustomerId("");
                    }}
                    disabled={loading}
                    placeholder="03XXXXXXXXX"
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              <p className="mt-2 text-[11px] leading-5 text-gray-400">
                Cash/Card par customer details zaroori nahi.
                Udhar ya Partial sale ke liye naam aur phone lazmi hain.
              </p>
            </div>

            {/* CART */}
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-800">
                Bill Items
              </h3>

              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  disabled={loading}
                  className="text-xs font-semibold text-red-500 hover:text-red-700"
                >
                  Clear all
                </button>
              )}
            </div>

            <div className="max-h-[420px] min-h-[130px] space-y-3 overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 py-9 text-center">
                  <ShoppingCart
                    size={30}
                    className="mb-2 text-gray-300"
                  />
                  <p className="text-sm font-semibold text-gray-500">
                    Your bill is empty
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    Add medicines from inventory
                  </p>
                </div>
              ) : (
                cart.map((item) => {
                  const itemProfitLoss =
                    (item.price - item.purchasePrice) *
                    item.quantity;

                  const priceChanged =
                    item.price !== item.originalPrice;

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-gray-100 p-3"
                    >
                      <div className="flex items-center gap-2">
                        <MedicineImage
                          src={item.image}
                          size="small"
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-gray-800">
                            {item.name}
                          </p>
                          <p className="mt-1 text-[11px] text-gray-500">
                            {item.unitLabel} · {item.tabletsPerUnit} tablet(s) per unit
                          </p>
                          <p className="mt-1 text-[10px] text-gray-500">
                            Purchase Cost: {formatPrice(item.purchasePrice)} / {item.unitLabel}
                          </p>
                        </div>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          disabled={loading}
                          className="text-gray-400 hover:text-red-500"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>

                      {/* CUSTOM PRICE */}
                      <div className="mt-3 rounded-lg bg-amber-50 p-3">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                            <Pencil size={13} />
                            Selling Price / {item.unitLabel}
                          </label>

                          {priceChanged && (
                            <button
                              type="button"
                              onClick={() => resetItemPrice(item.id)}
                              disabled={loading}
                              className="text-[10px] font-bold text-blue-700 hover:underline"
                            >
                              Reset ({formatPrice(item.originalPrice)})
                            </button>
                          )}
                        </div>

                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">
                            Rs.
                          </span>
                          <input
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={item.price}
                            disabled={loading}
                            onChange={(e) =>
                              updateItemPrice(
                                item.id,
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-amber-200 bg-white py-2.5 pl-10 pr-3 text-sm font-bold text-gray-900 outline-none focus:border-amber-500"
                          />
                        </div>

                        {priceChanged && (
                          <p className="mt-2 text-[10px] font-semibold text-amber-800">
                            Original: {formatPrice(item.originalPrice)} · New: {formatPrice(item.price)}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <button
                            onClick={() =>
                              updateQuantity(item.id, -1)
                            }
                            disabled={loading || item.quantity <= 1}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-gray-100 text-gray-700 disabled:opacity-40"
                          >
                            <Minus size={13} />
                          </button>

                          <span className="min-w-4 text-center text-sm font-bold">
                            {item.quantity}{" "}
                            {item.unit === "strip"
                              ? "strip(s)"
                              : "tablet(s)"}
                          </span>

                          <button
                            onClick={() =>
                              updateQuantity(item.id, 1)
                            }
                            disabled={
                              loading ||
                              item.quantity * item.tabletsPerUnit >=
                                item.stock
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 disabled:opacity-40"
                          >
                            <Plus size={13} />
                          </button>
                        </div>

                        <p className="text-sm font-bold text-gray-900">
                          {formatPrice(
                            item.price * item.quantity
                          )}
                        </p>
                      </div>

                      <div className="mt-2 flex justify-between text-[11px]">
                        <span className="text-gray-500">
                          Estimated profit / loss
                        </span>
                        <span
                          className={`font-bold ${
                            itemProfitLoss > 0
                              ? "text-emerald-600"
                              : itemProfitLoss < 0
                              ? "text-red-600"
                              : "text-gray-500"
                          }`}
                        >
                          {itemProfitLoss < 0 ? "Loss: " : "Profit: "}
                          {formatPrice(Math.abs(itemProfitLoss))}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="my-5 border-t border-dashed border-gray-200" />

            <div className="mb-3 flex justify-between text-sm text-gray-500">
              <span>Subtotal</span>
              <span className="font-semibold text-gray-800">
                {formatPrice(subtotal)}
              </span>
            </div>

            {/* DISCOUNT */}
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-gray-500">
                  <Tag size={14} />
                  Bill Discount (PKR)
                </label>

                <button
                  type="button"
                  onClick={() => setDiscount(0)}
                  disabled={loading || discountAmount === 0}
                  className="text-xs font-semibold text-red-500 hover:text-red-700 disabled:opacity-40"
                >
                  Clear
                </button>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-500">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  max={subtotal}
                  step="0.01"
                  value={discount}
                  disabled={loading || subtotal <= 0}
                  onChange={(e) =>
                    setDiscount(
                      Math.min(
                        subtotal,
                        Math.max(0, Number(e.target.value) || 0)
                      )
                    )
                  }
                  placeholder="Enter discount amount"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 py-3 pl-12 pr-4 text-sm font-semibold outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-50 disabled:opacity-50"
                />
              </div>

              <p className="mt-1.5 text-[11px] text-gray-400">
                Yeh discount poore bill par apply hoga.
              </p>

              <div className="mt-3 grid grid-cols-4 gap-2">
                {[10, 20, 50, 100].map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    disabled={loading || subtotal <= 0}
                    onClick={() =>
                      setDiscount(Math.min(amount, subtotal))
                    }
                    className="rounded-lg border border-gray-200 bg-white px-2 py-2 text-xs font-bold text-gray-600 transition hover:border-emerald-300 hover:bg-emerald-50 disabled:opacity-40"
                  >
                    Rs. {amount}
                  </button>
                ))}
              </div>
            </div>

            {/* DOCTOR PRACTICE FEE */}
            <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-blue-800">
                  Doctor Practice Fee
                </label>

                <button
                  type="button"
                  onClick={() => setDoctorPracticeFee(0)}
                  disabled={loading || doctorFeeAmount === 0}
                  className="text-xs font-semibold text-red-500 disabled:opacity-40"
                >
                  Clear
                </button>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-500">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={doctorPracticeFee}
                  disabled={loading}
                  onChange={(e) =>
                    setDoctorPracticeFee(
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  placeholder="Enter doctor fee"
                  className="w-full rounded-xl border border-blue-200 bg-white py-3 pl-12 pr-4 text-sm font-semibold outline-none focus:border-blue-500"
                />
              </div>

              <p className="mt-2 text-[11px] text-blue-700">
                Doctor ki practice fee bill mein add hogi.
              </p>
            </div>

            {/* CHARITY DONATION */}
            <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50/70 p-4">
              <div className="mb-2 flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wide text-amber-800">
                  Charity Donation
                </label>

                <button
                  type="button"
                  onClick={() => setCharityDonation(0)}
                  disabled={loading || charityAmount === 0}
                  className="text-xs font-semibold text-red-500 disabled:opacity-40"
                >
                  Clear
                </button>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-gray-500">
                  Rs.
                </span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={charityDonation}
                  disabled={loading}
                  onChange={(e) =>
                    setCharityDonation(
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  placeholder="Enter charity donation"
                  className="w-full rounded-xl border border-amber-200 bg-white py-3 pl-12 pr-4 text-sm font-semibold outline-none focus:border-amber-500"
                />
              </div>

              <p className="mt-2 text-[11px] text-amber-700">
                Charity se medicine ka bill cover hoga. Yeh amount customer ke bill mein extra add nahi hogi.
              </p>
              <div className="mt-3 flex items-center justify-between rounded-lg bg-white/80 px-3 py-2 text-xs">
                <span className="text-amber-800">Medicine bill covered</span>
                <span className="font-bold text-amber-900">{formatPrice(charityAppliedAmount)}</span>
              </div>
            </div>

            {/* TOTAL */}
            <div className="mt-5 rounded-xl bg-emerald-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Total Payable
              </p>

              <p className="mt-1 text-3xl font-extrabold tracking-tight text-[#153b35]">
                {formatPrice(total)}
              </p>

              <div className="mt-3 space-y-2 border-t border-emerald-200 pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-semibold">
                    {formatPrice(subtotal)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">Discount</span>
                  <span className="font-semibold text-red-600">
                    - {formatPrice(discountAmount)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">
                    Doctor Practice Fee
                  </span>
                  <span className="font-semibold">
                    {formatPrice(doctorFeeAmount)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-600">
                    Charity Support (Bill Covered)
                  </span>
                  <span className="font-semibold text-emerald-700">
                    - {formatPrice(charityAppliedAmount)}
                  </span>
                </div>

                <div className="flex justify-between border-t border-emerald-200 pt-3">
                  <span className="font-semibold text-gray-600">
                    Purchase Cost
                  </span>
                  <span className="font-bold text-gray-800">
                    {formatPrice(totalPurchaseCost)}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="font-semibold text-gray-600">
                    Estimated Medicine Profit / Loss
                  </span>
                  <span
                    className={`font-bold ${
                      estimatedProfitLoss >= 0
                        ? "text-emerald-700"
                        : "text-red-600"
                    }`}
                  >
                    {estimatedProfitLoss < 0 ? "Loss: " : "Profit: "}
                    {formatPrice(Math.abs(estimatedProfitLoss))}
                  </span>
                </div>
              </div>

              <p className="mt-2 text-[10px] text-gray-500">
                Charity medicine bill ko cover karti hai; doctor fee alag add hoti hai.
              </p>
            </div>

            {/* PAYMENT */}
            <div className="mt-5">
              <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
                Payment Method
              </p>

              <div className="grid grid-cols-2 gap-2">
                {paymentOptions.map((option) => {
                  const Icon = option.icon;

                  return (
                    <button
                      key={option.value}
                      disabled={loading}
                      onClick={() => {
                        setPaymentMethod(option.value);
                        setPaidAmount("");
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-sm font-bold transition ${
                        paymentMethod === option.value
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                          : "border-gray-200 text-gray-500 hover:bg-gray-50"
                      }`}
                    >
                      <Icon size={17} />
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {paymentMethod === "Partial" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <label className="mb-2 block text-xs font-bold text-amber-800">
                    Amount Received Now
                  </label>

                  <input
                    type="number"
                    min="0.01"
                    max={Math.max(0, total - 0.01)}
                    step="0.01"
                    value={paidAmount}
                    onChange={(e) =>
                      setPaidAmount(e.target.value)
                    }
                    placeholder="Enter received amount"
                    disabled={loading}
                    className="w-full rounded-xl border border-amber-200 bg-white px-4 py-3 text-sm outline-none focus:border-amber-500"
                  />

                  <div className="mt-3 flex justify-between text-sm">
                    <span className="text-gray-600">Paid now</span>
                    <span className="font-bold text-green-700">
                      {formatPrice(actualPaidAmount)}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-600">
                      Remaining Udhaar
                    </span>
                    <span className="font-bold text-red-600">
                      {formatPrice(remainingBalance)}
                    </span>
                  </div>
                </div>
              )}

              {paymentMethod === "Udhar" && (
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
                  <div className="flex items-center gap-2 text-red-700">
                    <Wallet size={19} />
                    <p className="text-sm font-bold">
                      Full Amount on Udhaar
                    </p>
                  </div>

                  <div className="mt-3 flex justify-between text-sm">
                    <span className="text-gray-600">Paid now</span>
                    <span className="font-bold text-green-700">
                      {formatPrice(0)}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-600">
                      Remaining Udhaar
                    </span>
                    <span className="font-bold text-red-600">
                      {formatPrice(total)}
                    </span>
                  </div>
                </div>
              )}

              {(paymentMethod === "Cash" ||
                paymentMethod === "Card") && (
                <div className="mt-4 rounded-xl border border-green-100 bg-green-50 p-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">
                      Paid amount
                    </span>
                    <span className="font-bold text-green-700">
                      {formatPrice(total)}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between text-sm">
                    <span className="text-gray-600">Remaining</span>
                    <span className="font-bold text-gray-700">
                      {formatPrice(0)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={handleCheckout}
              disabled={
                cart.length === 0 ||
                loading ||
                loadingMedicines ||
                hasMissingPurchasePrice
              }
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:shadow-none"
            >
              {loading ? (
                <>
                  <LoaderCircle
                    size={19}
                    className="animate-spin"
                  />
                  Processing Sale...
                </>
              ) : (
                <>
                  <CheckCircle size={19} />
                  Complete Sale
                </>
              )}
            </button>

            <p className="mt-3 text-center text-[11px] text-gray-400">
              Please verify items and amount before checkout.
            </p>
          </div>
        </aside>
      </div>

      {/* RECEIPT */}
      {showReceipt && completedSale && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                Sale Receipt
              </h2>
              <button
                onClick={finishSale}
                className="text-gray-400 hover:text-gray-700"
              >
                <X size={22} />
              </button>
            </div>

            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <CheckCircle size={32} />
              </div>
              <h3 className="text-lg font-bold text-gray-900">
                Sale Completed!
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {receiptInvoice}
              </p>
            </div>

            {/* CUSTOMER DETAILS */}
            <div className="mb-5 space-y-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Customer</span>
                <span className="text-right font-semibold">
                  {receiptCustomer}
                </span>
              </div>

              {receiptPhone && (
                <div className="flex justify-between gap-3">
                  <span className="text-gray-500">Phone</span>
                  <span className="text-right font-semibold">
                    {receiptPhone}
                  </span>
                </div>
              )}

              <div className="flex justify-between">
                <span className="text-gray-500">Payment</span>
                <span className="font-semibold">
                  {receiptPayment}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Date</span>
                <span className="text-right font-medium">
                  {receiptDate}
                </span>
              </div>
            </div>

            {/* RECEIPT ITEMS */}
            <div className="mb-4 max-h-40 space-y-3 overflow-y-auto border-y border-dashed py-4">
              {receiptItems.map((item, index) => (
                <div
                  key={item._id || index}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span className="text-gray-600">
                    {item.name} × {item.quantity} tablets
                  </span>
                  <span className="shrink-0 font-semibold">
                    {formatPrice(
                      item.subtotal ??
                        item.price * item.quantity
                    )}
                  </span>
                </div>
              ))}
            </div>

            {/* RECEIPT TOTALS */}
            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-gray-500">
                <span>Subtotal</span>
                <span>{formatPrice(receiptSubtotal)}</span>
              </div>

              <div className="flex justify-between text-red-500">
                <span>Discount</span>
                <span>- {formatPrice(receiptDiscount)}</span>
              </div>

              <div className="flex justify-between text-blue-700">
                <span>Doctor Practice Fee</span>
                <span className="font-semibold">
                  {formatPrice(receiptDoctorFee)}
                </span>
              </div>

              <div className="flex justify-between text-emerald-700">
                <span>Charity Support (Medicine Covered)</span>
                <span className="font-semibold">
                  {formatPrice(receiptCharity)}
                </span>
              </div>

              <div className="flex justify-between border-t pt-3 text-lg font-bold text-[#153b35]">
                <span>Total</span>
                <span>{formatPrice(receiptTotal)}</span>
              </div>

              <div className="flex justify-between text-green-700">
                <span>Paid Amount</span>
                <span className="font-bold">
                  {formatPrice(receiptPaid)}
                </span>
              </div>

              <div className="flex justify-between text-red-600">
                <span>Remaining Udhaar</span>
                <span className="font-bold">
                  {formatPrice(receiptRemaining)}
                </span>
              </div>

              <div className="flex justify-between text-gray-500">
                <span>Purchase Cost</span>
                <span>{formatPrice(receiptCost)}</span>
              </div>

              <div className="flex justify-between border-t pt-3 font-bold">
                <span>Gross Profit / Loss</span>
                <span
                  className={
                    receiptProfit >= 0
                      ? "text-emerald-700"
                      : "text-red-600"
                  }
                >
                  {receiptProfit < 0 ? "Loss: " : "Profit: "}
                  {formatPrice(Math.abs(receiptProfit))}
                </span>
              </div>
            </div>

            {receiptRemaining > 0 && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-center">
                <p className="text-xs font-semibold text-red-700">
                  Customer ka udhaar record ho gaya hai.
                </p>
                <p className="mt-1 text-lg font-bold text-red-700">
                  {formatPrice(receiptRemaining)}
                </p>
              </div>
            )}

            <button
              onClick={finishSale}
              className="mt-6 w-full rounded-xl bg-[#153b35] py-3.5 font-bold text-white transition hover:bg-emerald-700"
            >
              Start New Sale
            </button>
          </div>
        </div>
      )}
    </div>
  );
}