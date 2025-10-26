import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaCheck,
  FaCog,
  FaSpinner,
  FaDownload,
  FaShieldAlt,
  FaBuilding,
  FaGlobe,
  FaIdCard,
  FaMapMarkerAlt,
  FaIndustry,
  FaList,
  FaHashtag,
  FaCodeBranch,
  FaKey,
  FaSitemap,
} from "react-icons/fa";
import { BiRefresh } from "react-icons/bi";

export default function CertificateGenerator() {
  const [formData, setFormData] = useState({
    otp: "",
    countryCode: "",
    organizationName: "",
    organizationUnit: "",
    commonName: "",
    location: "",
    pcLocationBranch1: "",
    pcLocationBranch2: "",
    pcLocationBranch3: "",
    invoiceType: "",
    industry: "",
    vatNumber: "",
  });
  const [environment, setEnvironment] = useState("");
  const [commonAuto, setCommonAuto] = useState(true); // whether commonName should auto-update
  const [isGenerating, setIsGenerating] = useState(false);
  const [showPopup, setShowPopup] = useState(false);
  const [errors, setErrors] = useState({});
  const [canDownload, setCanDownload] = useState(false);
  const [imageDataUrl, setImageDataUrl] = useState("");
  const previewRef = useRef(null);
  const printRef = useRef(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    // if user edits commonName manually, disable auto-sync
    if (name === "commonName") {
      setCommonAuto(false);
      // remove all whitespace characters so commonName cannot contain spaces
      const sanitized = value.replace(/\s+/g, "");
      setFormData((prev) => ({ ...prev, commonName: sanitized }));
      if (errors[name]) {
        setErrors((prev) => ({ ...prev, [name]: "" }));
      }
      return;
    }
    // If editing VAT number, keep digits only and max 15 chars
    if (name === "vatNumber") {
      const digits = value.replace(/\D/g, "").slice(0, 15);
      setFormData((prev) => {
        // determine if we should enter TIN mode (11th digit === '1')
        const isTin = digits.length >= 11 && digits.charAt(10) === "1";
        return {
          ...prev,
          vatNumber: digits,
          // if switching to tin mode, clear organizationUnit to force TIN entry
          organizationUnit: isTin ? "" : prev.organizationUnit,
        };
      });
      if (errors[name]) {
        setErrors((prev) => ({ ...prev, [name]: "" }));
      }
      return;
    }

    // If organizationUnit and we are in TIN mode, accept digits only and max 10
    const isTinMode =
      formData.vatNumber &&
      formData.vatNumber.length >= 11 &&
      formData.vatNumber.charAt(10) === "1";

    if (name === "organizationUnit" && isTinMode) {
      const digits = value.replace(/\D/g, "").slice(0, 10);
      setFormData((prev) => ({ ...prev, organizationUnit: digits }));
      if (errors[name]) {
        setErrors((prev) => ({ ...prev, [name]: "" }));
      }
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (formData.vatNumber) {
      const vatRegex = /^\d{15}$/;
      if (!vatRegex.test(formData.vatNumber)) {
        newErrors.vatNumber = "Invalid VAT number";
      } else if (!formData.vatNumber.endsWith("3")) {
        newErrors.vatNumber = "Invalid VAT number";
      }
    }

    // If VAT indicates TIN mode (11th digit === '1'), organizationUnit must be 10 digits
    const isTinMode =
      formData.vatNumber &&
      formData.vatNumber.length >= 11 &&
      formData.vatNumber.charAt(10) === "1";

    if (isTinMode) {
      const tinRegex = /^\d{10}$/;
      if (!tinRegex.test(formData.organizationUnit)) {
        newErrors.organizationUnit = "Invalid TIN number (must be 10 digits)";
      }
    }

    if (!environment) {
      newErrors.environment = "Please select an environment";
    }

    // commonName must not be empty or whitespace-only
    if (!formData.commonName || !formData.commonName.toString().trim()) {
      newErrors.commonName = "Common Name is required";
    }

    if (!formData.otp) {
      newErrors.otp = "OTP is required";
    } else if (formData.otp) {
      const otpRegex = /^\d{6}$/;
      if (!otpRegex.test(formData.otp)) {
        newErrors.otp = "Invalid Otp number";
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsGenerating(true);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setIsGenerating(false);
    // build combined branches string: 1-(val)|2-(val)|3-(val)
    const b1 = formData.pcLocationBranch1 || "";
    const b2 = formData.pcLocationBranch2 || "";
    const b3 = formData.pcLocationBranch3 || "";
    const branchesCombined = `1-${b1}|2-${b2}|3-${b3}`;

    // include in popup state by storing in a temporary field on formData (non-persistent)
    setFormData((prev) => ({ ...prev, _branchesCombined: branchesCombined }));
    console.log("Submitting payload, branches:", branchesCombined);
    // capture the preview card as an image
    try {
      const html2canvas = (await import("html2canvas")).default;
      if (printRef.current) {
        const canvas = await html2canvas(printRef.current, {
          backgroundColor: null,
          scale: 2,
          useCORS: true,
        });
        const dataUrl = canvas.toDataURL("image/png");
        setImageDataUrl(dataUrl);
        setCanDownload(true);
        // trigger immediate download with improved filename
        const safeName = (formData.commonName || "certificate").replace(/[^A-Za-z0-9_-]/g, "_");
        const ts = new Date();
        const pad = (n) => String(n).padStart(2, "0");
        const stamp = `${ts.getFullYear()}${pad(ts.getMonth()+1)}${pad(ts.getDate())}-${pad(ts.getHours())}${pad(ts.getMinutes())}`;
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = `ZATCA_${safeName}_${stamp}.png`;
        a.click();
      }
    } catch (err) {
      console.error("Failed to capture preview:", err);
    }

    setShowPopup(true);
  };

  const closePopup = () => {
    setShowPopup(false);
  };

  // keep commonName in sync: OrganizationName-<number> (no environment prefix)
  useEffect(() => {
    if (!commonAuto) return;
    const vat = formData.vatNumber || "";
    const isTinMode = vat && vat.length >= 11 && vat.charAt(10) === "1";
    const numberPart = isTinMode
      ? (formData.organizationUnit || "")
      : vat;
    if (!numberPart) return;
    const namePart = (formData.organizationName || "Name").replace(/\s+/g, "");
    const generated = `${namePart}-${numberPart}`;
    setFormData((prev) => ({ ...prev, commonName: generated }));
  }, [formData.vatNumber, formData.organizationUnit, formData.organizationName, commonAuto]);

  const inputVariants = {
    focus: {
      scale: 1.02,
      transition: { duration: 0.2 },
    },
  };

  const buttonVariants = {
    initial: { scale: 1 },
    hover: {
      scale: 1.05,
      transition: { duration: 0.2 },
    },
    tap: { scale: 0.95 },
  };

  const popupVariants = {
    hidden: {
      opacity: 0,
      scale: 0.8,
    },
    visible: {
      opacity: 1,
      scale: 1,
      transition: {
        type: "spring",
        damping: 25,
        stiffness: 300,
      },
    },
    exit: {
      opacity: 0,
      scale: 0.8,
      transition: { duration: 0.2 },
    },
  };

  const environmentButtons = [
    { id: "Testing", label: "Testing", icon: "✅" },
    { id: "simulation", label: "Simulation", icon: "🔄" },
    { id: "production", label: "Production", icon: "🚀" },
  ];

  return (
      <div className="min-h-screen relative flex items-center justify-center p-6 bg-gradient-to-b from-white via-sky-50 to-indigo-50 overflow-hidden">
        <div className="pointer-events-none absolute -top-36 -left-28 w-[520px] h-[520px] rounded-full bg-gradient-to-tr from-pink-200 via-yellow-100 to-transparent blur-3xl opacity-80" />
        <div className="pointer-events-none absolute -bottom-44 -right-36 w-[640px] h-[640px] rounded-full bg-gradient-to-l from-amber-100 via-cyan-100 to-transparent blur-2xl opacity-70" />

        <div className="max-w-5xl w-full bg-white rounded-3xl shadow-2xl p-6 sm:p-8 relative z-10">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="mx-auto max-w-3xl rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50 via-sky-50 to-purple-50 p-4 sm:p-6">
              <div className="flex items-center justify-center gap-3 mb-2">
                <FaShieldAlt className="text-green-500" />
                <h1 className="text-3xl font-bold">ZATCA Certificate Generator</h1>
                <FaCog className="text-slate-500" />
              </div>

            {/* Hidden printable summary (captured for download) */}
            <div
              ref={printRef}
              className="fixed -left-[10000px] top-0 w-[900px] bg-white p-6 text-slate-800"
            >
              <h2 className="text-2xl font-bold mb-4">ZATCA Certificate Details</h2>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="font-semibold">Organization Name</div>
                <div>{formData.organizationName || "—"}</div>
                <div className="font-semibold">Environment</div>
                <div className="capitalize">{environment || "—"}</div>
                <div className="font-semibold">Country Code</div>
                <div>{formData.countryCode || "—"}</div>
                <div className="font-semibold">VAT Number</div>
                <div>{formData.vatNumber || "—"}</div>
                <div className="font-semibold">Organization Unit / TIN</div>
                <div>{formData.organizationUnit || "—"}</div>
                <div className="font-semibold">Common Name</div>
                <div className="break-all">{formData.commonName || "—"}</div>
                <div className="font-semibold">Invoice Type</div>
                <div>{formData.invoiceType || "—"}</div>
                <div className="font-semibold">Industry</div>
                <div>{formData.industry || "—"}</div>
                <div className="font-semibold">Location</div>
                <div>{formData.location || "—"}</div>
                <div className="font-semibold">PC Location 1</div>
                <div className="break-all">{formData.pcLocationBranch1 || "—"}</div>
                <div className="font-semibold">PC Location 2</div>
                <div className="break-all">{formData.pcLocationBranch2 || "—"}</div>
                <div className="font-semibold">PC Location 3</div>
                <div className="break-all">{formData.pcLocationBranch3 || "—"}</div>
              </div>
              <div className="mt-6 text-xs text-slate-500">Generated at: {new Date().toLocaleString()}</div>
            </div>
              <p className="text-slate-700 max-w-2xl mx-auto italic flex items-center justify-center gap-2">
                <span className="text-indigo-500">“</span>
                Generate your e‑invoicing compliance certificate — fast, clear, and compliant.
                <span className="text-indigo-500">”</span>
              </p>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Organization Name */}
            <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                <FaBuilding />
              </span>
              <input
                type="text"
                name="organizationName"
                value={formData.organizationName}
                onChange={handleInputChange}
                className="w-full pl-10 pr-3 py-2 border-2 border-gray-400 rounded-xl bg-gray-50 focus:border-blue-500 focus:ring-0.5 focus:ring-blue-100 outline-none transition-all duration-300"
                placeholder="Rent RO LLC"
                required
              />
              <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                Organization Name
              </label>
            </motion.div>

            {/* Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Left */}
              <div className="space-y-6">
                <div className="space-y-1">
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-1">
                    <FaGlobe className="text-indigo-500" />
                    <span>Select Environment *</span>
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {environmentButtons.map((env) => (
                      <motion.button
                        key={env.id}
                        type="button"
                        variants={buttonVariants}
                        whileHover="hover"
                        whileTap="tap"
                        onClick={() => {
                          setEnvironment(env.id);
                          if (errors.environment) setErrors((p) => ({ ...p, environment: "" }));
                          const map = { Testing: { col1: "TST" }, simulation: { col1: "SIM" }, production: { col1: "POD" } };
                          const picked = map[env.id] || {};
                          setFormData((prev) => ({ ...prev, pcLocationBranch1: picked.col1 || prev.pcLocationBranch1 }));
                          setCommonAuto(true);
                        }}
                        className={`p-2 rounded-xl font-medium transition-all duration-300 border-2 ${
                          environment === env.id
                            ? "bg-green-500 text-white border-green-500 shadow-lg scale-105"
                            : "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                        }`}
                      >
                        <div className="flex flex-col items-center">
                          <span className="text-sm font-semibold">{env.icon} {env.label}</span>
                        </div>
                      </motion.button>
                    ))}
                  </div>
                  {errors.environment && <p className="text-red-500 text-sm mt-2">{errors.environment}</p>}
                </div>

                {/* Country */}
                <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaGlobe /></span>
                  <select
                    name="countryCode"
                    value={formData.countryCode}
                    onChange={handleInputChange}
                    className="w-full pl-10 pr-24 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                    required
                  >
                    <option value="SA">SA — Saudi Arabia</option>
                    <option value="ARE">ARE — United Arab Emirates</option>
                    <option value="IN">IN — India</option>
                  </select>
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">Country Code</label>
                  <span className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold px-2 py-1 rounded-full ${
                    formData.countryCode === "SA" ? "bg-green-100 text-green-700" : formData.countryCode === "ARE" ? "bg-amber-100 text-amber-700" : formData.countryCode === "IN" ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-600"
                  }`}>{formData.countryCode || "—"}</span>
                </motion.div>

                {/* OTP */}
                <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaKey /></span>
                  <input type="text" name="otp" value={formData.otp} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300" placeholder="OTP code" required />
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">OTP</label>
                  {errors.otp && <p className="text-red-500 text-sm mt-1 ml-2">{errors.otp}</p>}
                </motion.div>

                {/* VAT */}
                <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaIdCard /></span>
                  <input type="text" name="vatNumber" value={formData.vatNumber} onChange={handleInputChange} className={`w-full pl-10 pr-3 py-2 border-2 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 outline-none transition-all duration-300 ${errors.vatNumber ? "border-red-500 focus:border-red-500 focus:ring-red-100" : "border-gray-200 focus:border-blue-500 focus:ring-blue-100"}`} placeholder="300000000000003" required />
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">VAT Number</label>
                  {errors.vatNumber && <p className="text-red-500 text-sm mt-1 ml-2">{errors.vatNumber}</p>}
                </motion.div>

                {/* Org Unit / TIN */}
                <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaSitemap /></span>
                  <input type="text" name="organizationUnit" value={formData.organizationUnit} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300" placeholder="Riyadh Branch or 10-digit TIN" required />
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">Organization Unit / TIN</label>
                </motion.div>
              </div>

              {/* Right */}
              <div className="space-y-6 sm:pt-3">
                {/* Common Name */}
                <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaHashtag /></span>
                  <input type="text" name="commonName" value={formData.commonName} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-black focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300" placeholder="Name-300000000000003" required />
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">Common Name (Name-Number)</label>
                </motion.div>

                {/* PC Location triplet */}
                <div className="flex gap-2 items-center">
                  <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaCodeBranch /></span>
                    <input type="text" name="pcLocationBranch1" value={formData.pcLocationBranch1} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300 font-mono" placeholder="RIYADH_MAIN|CENTRAL_BRANCH" required />
                    <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">1. RIYADH_MAI</label>
                  </motion.div>
                  <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaCodeBranch /></span>
                    <input type="text" name="pcLocationBranch2" value={formData.pcLocationBranch2} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300 font-mono" placeholder="Your Id" required />
                    <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">2. Your ID</label>
                  </motion.div>
                  <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaKey /></span>
                    <input type="text" name="pcLocationBranch3" value={formData.pcLocationBranch3} readOnly className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-200" />
                    <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">3</label>
                  </motion.div>
                  <motion.button type="button" whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={() => {
                    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
                    let s = ""; for (let i=0;i<14;i++) s += chars[Math.floor(Math.random()*chars.length)];
                    setFormData((p)=>({ ...p, pcLocationBranch3: s }));
                  }} className="flex items-center justify-center p-2 bg-green-500 text-white border-green-500 rounded-xl shadow-md">
                    <BiRefresh className="w-5 h-5" />
                  </motion.button>
                </div>

                {/* Invoice/Industry */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                    <select name="invoiceType" value={formData.invoiceType} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300" required>
                      <option value="">Invoice Type</option>
                      <option value="1100">Standard (1100)</option>
                      <option value="0011">Simplified (0011)</option>
                    </select>
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaList /></span>
                    <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">Invoice Type</label>
                  </motion.div>
                  <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaIndustry /></span>
                    <input type="text" name="industry" value={formData.industry} onChange={handleInputChange} className="w-full pl-10 pr-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300" placeholder="Retail" required />
                    <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">Industry</label>
                  </motion.div>
                </div>

                {/* Location */}
                <motion.div className="relative" whileFocus="focus" variants={inputVariants}>
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><FaMapMarkerAlt /></span>
                  <input type="text" name="location" value={formData.location} onChange={handleInputChange} className="w-full pl-10 pr-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all duration-300" placeholder="Riyadh" required />
                  <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">Location</label>
                </motion.div>
              </div>
            </div>

            {/* Preview */}
            <div ref={previewRef} className="mt-4 rounded-2xl border border-indigo-100 bg-gradient-to-b from-indigo-50/60 to-sky-50/60 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-purple-600">🎖️</span>
                <h2 className="font-semibold text-lg">Certificate Preview</h2>
                <span className="ml-auto text-yellow-500">✨</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 bg-white rounded-xl p-3 border"><FaBuilding className="text-slate-500" /><span className="text-sm text-slate-500">Organization:</span><span className="ml-auto font-medium">{formData.organizationName || "—"}</span></div>
                <div className="flex items-center gap-2 bg-white rounded-xl p-3 border"><FaGlobe className="text-slate-500" /><span className="text-sm text-slate-500">Environment:</span><span className="ml-auto font-medium capitalize">{environment || "—"}</span></div>
                <div className="flex items-center gap-2 bg-white rounded-xl p-3 border"><FaIdCard className="text-slate-500" /><span className="text-sm text-slate-500">VAT Number:</span><span className="ml-auto font-medium">{formData.vatNumber || "—"}</span></div>
                <div className="flex items-center gap-2 bg-white rounded-xl p-3 border"><FaMapMarkerAlt className="text-slate-500" /><span className="text-sm text-slate-500">Location:</span><span className="ml-auto font-medium">{formData.location || "—"}</span></div>
                <div className="flex items-center gap-2 bg-white rounded-xl p-3 border sm:col-span-2"><FaHashtag className="text-slate-500" /><span className="text-sm text-slate-500">Common Name:</span><span className="ml-auto font-medium break-all">{formData.commonName || "—"}</span></div>
              </div>
              {/* Removed QR and watermark */}
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center mt-6">
              <motion.button type="submit" disabled={isGenerating} variants={buttonVariants} initial="initial" whileHover="hover" whileTap="tap" className="flex items-center gap-3 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 text-white py-2.5 px-6 rounded-xl shadow-[0_4px_20px_rgba(56,189,248,0.4)] hover:shadow-[0_6px_25px_rgba(56,189,248,0.5)] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed text-base font-semibold tracking-wide">
                {isGenerating ? (<motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}><FaSpinner className="text-white text-xl" /></motion.div>) : (<FaDownload className="text-lg" />)}
                {isGenerating ? "Generating..." : "Download"}
              </motion.button>
            </div>
          </form>
        </div>
      {/* Success Popup */}
      <AnimatePresence>
        {showPopup && (
          <motion.div
            className="fixed inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closePopup}
          >
            <motion.div
              variants={popupVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full mx-4 border border-gray-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <motion.div
                  className="w-20 h-20 bg-gradient-to-r from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                >
                  <FaCheck className="text-white text-3xl" />
                </motion.div>
                <h3 className="text-2xl font-bold text-gray-800 mb-3">
                  Certificate Generated!
                </h3>
                <p className="text-gray-600 mb-6">
                  Your ZATCA certificate has been generated successfully and is
                  ready for download.
                </p>

                <div className="bg-gray-50 rounded-xl p-4 mb-6 border">
                  <p className="text-sm font-semibold text-gray-700 mb-2">
                    Serial Number:
                  </p>
                  <p className="text-sm font-mono text-gray-800 bg-white p-2 rounded border">
                    <span className="text-blue-500">certificate_GEN</span>
                  </p>
                  {formData._branchesCombined && (
                    <>
                      <p className="text-sm font-semibold text-gray-700 mb-2 mt-3">
                        Branches:
                      </p>
                      <p className="text-sm font-mono text-gray-800 bg-white p-2 rounded border">
                        {formData._branchesCombined}
                      </p>
                    </>
                  )}
                  <p className="text-xs text-gray-500 mt-2">
                    Environment:{" "}
                    <span className="capitalize font-semibold">
                      {environment}
                    </span>
                  </p>
                </div>

                <div className="flex gap-3">
                  <motion.button
                    onClick={closePopup}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    className="flex-1 border border-gray-200 text-slate-700 py-2 px-4 rounded-xl hover:bg-gray-50 transition-colors duration-200 font-semibold"
                  >
                    Close
                  </motion.button>
                  <motion.button
                    onClick={closePopup}
                    whileHover={{
                      scale: 1.05,
                      boxShadow: "0 8px 25px rgba(59,130,246,0.4)",
                    }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 text-white rounded-xl py-2.5 px-5 font-semibold flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(59,130,246,0.3)] hover:shadow-[0_6px_25px_rgba(59,130,246,0.45)] transition-all duration-300"
                  >
                    <FaDownload className="text-lg" />
                    Download
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
  );
}
