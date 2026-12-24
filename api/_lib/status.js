
export const GROUP = "Philippine government sources";

export const SOURCES = [
  {
    plan: "philippines_driving_license",
    code: "LTO",
    name: "LTO verification",
    endpoint: "/api/v3/verifications/philippines/driving-license-passthrough",
    testInput: { licenseNumber: process.env.STATUS_TEST_LTO_LICENSE },
  },
  {
    plan: "philippines_prc",
    code: "PRC",
    name: "PRC verification",
    endpoint: "/api/v3/verifications/philippines/prc-passthrough",
    testInput: { profession: "NURSE", licenseNo: "0000000", dateOfBirth: "1990-01-01" },
  },
  {
    plan: "philippines_national_police",
    code: "PNP",
    name: "PNP verification",
    endpoint: "/api/v3/verifications/philippines/national-police-passthrough",
    testInput: { clearanceNo: "000000000000", surname: "TEST" },
  },
  {
    plan: "philippines_nbi_clearance",
    code: "NBI",
    name: "NBI verification",
    endpoint: "/api/v3/verifications/philippines/nbi-passthrough",
    testInput: { clearanceNo: "TEST000000000000" },
  },
  {
    plan: "philippines_social_security",
    code: "SSS",
    name: "SSS verification",
    endpoint: "/api/v3/verifications/philippines/social-security-passthrough",
    testInput: { crnSsNumber: "0000000000" },
  },
  {
    plan: "philippines_tin",
    code: "TIN",
    name: "BIR TIN verification",
    endpoint: "/api/v3/verifications/philippines/tin-passthrough",
    testInput: {
      tin: "000000000", branchCode: "00000",
      firstName: "TEST", middleName: "", lastName: "TEST",
      suffixDescription: "", genderDescription: "Male", birthDate: "1990-01-01",
    },
  },
  {
    plan: "philippines_business_name_verification",
    code: "DTI",
    name: "DTI Business Name verification",
    endpoint: "/api/v3/verifications/philippines/business-name-passthrough",
    testInput: { businessName: "IDMETA STATUS CHECK TEST" },
  },
];