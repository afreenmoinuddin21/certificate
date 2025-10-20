import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaCheck,
  FaCog,
  FaSpinner,
  FaDownload,
  FaShieldAlt,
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
    setShowPopup(true);
  };

  const closePopup = () => {
    setShowPopup(false);
  };

  // keep commonName in sync when vat or tin change and environment is selected
  useEffect(() => {
    if (!commonAuto) return;
    if (!environment) return;

    const vat = formData.vatNumber || "";
    const isTinMode = vat && vat.length >= 11 && vat.charAt(10) === "1";
    const tin =
      isTinMode && formData.organizationUnit ? formData.organizationUnit : "";

    const prefixMap = {
      Testing: "TST-",
      simulation: "SIM-",
      production: "POD-",
    };
    const prefix = prefixMap[environment] || "";

    let generated = prefix;
    const orgOrTin = (formData.organizationUnit || "").replace(/\s+/g, "");
    if (orgOrTin) {
      generated += orgOrTin;
      if (vat) generated += `-${vat}`;
    } else if (vat) {
      generated += vat;
    }
    generated = generated.replace(/\s+/g, "");

    // if no vat and no tin, don't overwrite
    if (!vat && !tin) return;

    setFormData((prev) => ({ ...prev, commonName: generated }));
  }, [formData.vatNumber, formData.organizationUnit, environment, commonAuto]);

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
      <div className="max-w-4xl w-full bg-white backdrop-blur-sm rounded-3xl shadow-2xl p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <h1 className="text-3xl font-bold">ZATCA Certificate Generator</h1>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Organization Name - Full Width */}
          <motion.div
            className="relative"
            whileFocus="focus"
            variants={inputVariants}
          >
            <input
              type="text"
              name="organizationName"
              value={formData.organizationName}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border-2 border-gray-400 rounded-xl bg-gray-50 focus:border-blue-500 focus:ring-0.5 focus:ring-blue-100 outline-none transition-all duration-300"
              placeholder="Rent RO LLC"
              required
            />
            <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left  bg-white px-1 transform -translate-y-7 scale-75">
              Organization Name
            </label>
          </motion.div>

          {/* Grid Layout for Inputs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column */}
            <div className="space-y-6">
              {/* Environment Selection */}
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-gray-700 mb-1">
                  Select Environment *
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
                        // set chosen environment
                        setEnvironment(env.id);
                        if (errors.environment) {
                          setErrors((prev) => ({ ...prev, environment: "" }));
                        }

                        // map environment id to prefixes/column values
                        const map = {
                          Testing: { prefix: "TST-", col1: "TST" },
                          simulation: { prefix: "SIM-", col1: "SIM" },
                          production: { prefix: "POD-", col1: "POD" },
                        };
                        const picked = map[env.id] || {};

                        setFormData((prev) => {
                          // Determine TIN mode and values
                          const vat = prev.vatNumber || "";
                          const isTinMode =
                            vat && vat.length >= 11 && vat.charAt(10) === "1";
                          const tin =
                            isTinMode && prev.organizationUnit
                              ? prev.organizationUnit
                              : "";

                          // Build common name: prefix + (organizationUnit or tin) + '-' + vat
                          // Use organizationUnit when present (it will contain TIN when in TIN mode)
                          const orgOrTin = (
                            prev.organizationUnit || ""
                          ).replace(/\s+/g, "");
                          let generated = picked.prefix || "";
                          if (orgOrTin) {
                            generated += orgOrTin;
                            if (vat) generated += `-${vat}`;
                          } else if (vat) {
                            generated += vat;
                          } else {
                            // nothing to append, fallback to previous common name without duplicate prefix
                            const normalizedCommon = (
                              prev.commonName || ""
                            ).replace(/^(TST-|SIM-|POD-)/i, "");
                            generated = picked.prefix
                              ? `${picked.prefix}${normalizedCommon}`
                              : normalizedCommon;
                          }
                          // remove whitespace from generated commonName
                          generated = generated.replace(/\s+/g, "");

                          return {
                            ...prev,
                            commonName: generated,
                            pcLocationBranch1:
                              picked.col1 || prev.pcLocationBranch1,
                          };
                        });
                        // enable auto-sync after selecting environment
                        setCommonAuto(true);
                      }}
                      className={`p-2 rounded-xl font-medium transition-all duration-300 border-2 ${
                        environment === env.id
                          ? "bg-green-500 text-white border-green-500 shadow-lg scale-105"
                          : "bg-gray-100 text-gray-600 border-gray-200 hover:bg-gray-200"
                      }`}
                    >
                      <div className="flex flex-col items-center">
                        <span className="text-sm font-semibold">
                          {env.icon} {env.label}
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>
                {errors.environment && (
                  <p className="text-red-500 text-sm mt-2">
                    {errors.environment}
                  </p>
                )}
              </div>

              {/* Country & Location Row */}
              <div className="grid grid-cols-2 gap-4">
                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <select
                    name="countryCode"
                    value={formData.countryCode}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                    required
                    placeholder="Select Country"
                  >
                    <option value="SA">Saudi Arabia</option>
                    <option value="AE">United Arab Emirates</option>
                  </select>
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    Country Code
                  </label>
                </motion.div>

                {/* OTP - Full Width */}
                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <input
                    type="text"
                    name="otp"
                    value={formData.otp}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                    placeholder="OTP code"
                    required
                  />
                  <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    OTP
                  </label>
                  {errors.otp && (
                    <p className="text-red-500 text-sm mt-1 ml-2">
                      {errors.otp}
                    </p>
                  )}
                </motion.div>
              </div>
              <motion.div
                className="relative"
                whileFocus="focus"
                variants={inputVariants}
              >
                <input
                  type="text"
                  name="vatNumber"
                  value={formData.vatNumber}
                  onChange={handleInputChange}
                  className={`w-full px-3 py-2 border-2 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 outline-none transition-all duration-300 ${
                    errors.vatNumber
                      ? "border-red-500 focus:border-red-500 focus:ring-red-100"
                      : "border-gray-200 focus:border-blue-500 focus:ring-blue-100"
                  }`}
                  placeholder="300000000000003"
                  required
                />
                <label className="absolute left-4 top-3 font-semibold  text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                  VAT Number
                </label>
                {errors.vatNumber && (
                  <p className="text-red-500 text-sm mt-1 ml-2">
                    {errors.vatNumber}
                  </p>
                )}
              </motion.div>

              {/* Organization Unit - Full Width */}
              <motion.div
                className="relative"
                whileFocus="focus"
                variants={inputVariants}
              >
                {
                  // determine TIN mode for UI
                }
                {(() => {
                  const isTinMode =
                    formData.vatNumber &&
                    formData.vatNumber.length >= 11 &&
                    formData.vatNumber.charAt(10) === "1";
                  return (
                    <>
                      <input
                        type="text"
                        name="organizationUnit"
                        value={formData.organizationUnit}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                        placeholder={
                          isTinMode ? "Enter 10-digit TIN" : "Riyadh Branch"
                        }
                        required
                      />
                      <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                        {isTinMode ? "TIN Number" : "Organization Unit"}
                      </label>
                    </>
                  );
                })()}
              </motion.div>
            </div>

            {/* Right Column */}
            <div className="space-y-6 sm:pt-3">
              <motion.div
                className="relative"
                whileFocus="focus"
                variants={inputVariants}
              >
                <input
                  type="text"
                  name="commonName"
                  value={formData.commonName}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-black focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                  placeholder="Name-300000000000003"
                  required
                />
                <label className="absolute left-4 top-3 font-semibold text-gray-700 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                  Common Name
                </label>
                {errors.commonName && (
                  <p className="text-red-500 text-sm mt-1 ml-2">
                    {errors.commonName}
                  </p>
                )}
              </motion.div>

              <div className="flex gap-2 items-center">
                {/* PC Location & Branch - Combined */}
                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <input
                    type="text"
                    name="pcLocationBranch1"
                    value={formData.pcLocationBranch1}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300 font-mono"
                    placeholder="RIYADH_MAIN|CENTRAL_BRANCH"
                    required
                  />
                  <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    1
                  </label>
                </motion.div>
                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <input
                    type="text"
                    name="pcLocationBranch2"
                    value={formData.pcLocationBranch2}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300 font-mono"
                    placeholder="Your Id"
                    required
                  />
                  <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    2
                  </label>
                </motion.div>
                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <input
                    type="text"
                    name="pcLocationBranch3"
                    value={formData.pcLocationBranch3}
                    readOnly
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-200"
                  />
                  <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    3
                  </label>
                </motion.div>
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    // generate mixed-case alphanumeric key (default length 14)
                    const genKey = (len = 14) => {
                      const chars =
                        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
                      let result = "";
                      try {
                        if (
                          typeof crypto !== "undefined" &&
                          crypto.getRandomValues
                        ) {
                          const arr = new Uint32Array(len);
                          crypto.getRandomValues(arr);
                          for (let i = 0; i < len; i++) {
                            result += chars[arr[i] % chars.length];
                          }
                          return result;
                        }
                      } catch (e) {
                        // fall back to Math.random below
                      }

                      for (let i = 0; i < len; i++) {
                        result += chars.charAt(
                          Math.floor(Math.random() * chars.length)
                        );
                      }
                      return result;
                    };

                    const randomKey = genKey(14);
                    setFormData((prev) => ({
                      ...prev,
                      pcLocationBranch3: randomKey,
                    }));
                  }}
                  className="flex items-center justify-center p-2 bg-green-500 text-white border-green-500 rounded-xl shadow-md transition-all duration-200"
                  aria-label="Generate key"
                >
                  <BiRefresh className="w-5 h-5" />
                </motion.button>
              </div>

              {/* Invoice Type & Industry Row */}
              <div className="grid grid-cols-2 gap-4">
                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <select
                    name="invoiceType"
                    value={formData.invoiceType}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                    required
                  >
                    <option value="">Invoice Type</option>
                    <option value="1100">Standard (1100)</option>
                    <option value="0011">Simplified (0011)</option>
                  </select>
                  <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    Invoice Type
                  </label>
                </motion.div>

                <motion.div
                  className="relative"
                  whileFocus="focus"
                  variants={inputVariants}
                >
                  <input
                    type="text"
                    name="industry"
                    value={formData.industry}
                    onChange={handleInputChange}
                    className="w-full px-3 py-2 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all duration-300"
                    placeholder="Retail"
                    required
                  />
                  <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                    Industry
                  </label>
                </motion.div>
              </div>
              <motion.div
                className="relative"
                whileFocus="focus"
                variants={inputVariants}
              >
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all duration-300"
                  placeholder="Riyadh"
                  required
                />
                <label className="absolute left-4 top-3 text-gray-500 pointer-events-none transition-all duration-300 origin-left bg-white px-1 transform -translate-y-7 scale-75">
                  Location
                </label>
              </motion.div>
            </div>
          </div>

          {/* Generate Button - Centered */}
          <div className="flex justify-center mt-8">
            <motion.button
              type="submit"
              disabled={isGenerating}
              variants={buttonVariants}
              initial="initial"
              whileHover="hover"
              whileTap="tap"
              className="flex items-center gap-3 bg-gradient-to-r from-sky-400 via-blue-500 to-indigo-500 text-white py-2.5 px-6 rounded-xl shadow-[0_4px_20px_rgba(56,189,248,0.4)] hover:shadow-[0_6px_25px_rgba(56,189,248,0.5)] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed text-base font-semibold tracking-wide"
            >
              {isGenerating ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                >
                  <FaSpinner className="text-white text-xl" />
                </motion.div>
              ) : (
                <></>
              )}
              {isGenerating ? "Generating..." : "Generate Certificate"}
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
