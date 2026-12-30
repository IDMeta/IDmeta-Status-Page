// Every source the status check calls, one list per category.
// testInput is made-up data: we only want to know if the source answers, not to find a real person.

const PH_SOURCES = [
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
  {
    plan: "philippines_umid_ssn",
    code: "UMID",
    name: "UMID verification",
    endpoint: "/api/v3/verifications/philippines/umid-ssn-passthrough",
    testInput: { documentNumber: "000000000000" },
  },
  {
    plan: "philippines_ndrp",
    code: "NDRP",
    name: "NDRP verification",
    endpoint: "/api/v3/verifications/philippines/ndrp-passthrough",
    testInput: { fullName: "IDMETA STATUS CHECK TEST" },
  },
  {
    plan: "qr_verification",
    code: "PHILSYS_QR",
    name: "PhilSys QR verification",
    endpoint: "/api/v3/verifications/philippines/philsys-qr-check-passthrough",
    testInput: { qrValue: "PH1:IDMETA-STATUS-CHECK-TEST" },
  },
  {
    plan: "philsys_check_tier_1",
    code: "PHILSYS_1",
    name: "PhilSys Check Tier 1 verification",
    endpoint: "/api/v3/verifications/philippines/philsys-check-tier-1-passthrough",
    testInput: { pcn: "0000000000000000", faceLivenessSessionId: "idmeta-status-check" },
    expectedError: "faceLivenessSessionId", // PhilSys rejecting our fake face scan = it's up
  },
  {
    plan: "philsys_check_tier_2",
    code: "PHILSYS_2",
    name: "PhilSys Check Tier 2 verification",
    endpoint: "/api/v3/verifications/philippines/philsys-check-passthrough",
    testInput: { pcn: "0000000000000000", faceLivenessSessionId: "idmeta-status-check" },
    expectedError: "faceLivenessSessionId", // PhilSys rejecting our fake face scan = it's up
  },
];

const ID_SOURCES = [
  {
    plan: "dukcapil",
    code: "DUKCAPIL",
    name: "Dukcapil verification",
    endpoint: "/api/v3/verifications/indonesia/dukcapil-passthrough",
    testInput: { nik: "0000000000000000", name: "IDMETA STATUS TEST", dateOfBirth: "1990-01-01" },
  },
  {
    plan: "dukcapil_facematch",
    code: "DUKCAPIL_FACE",
    name: "Dukcapil Face Match verification",
    endpoint: "/api/v3/verifications/indonesia/dukcapil-facematch-passthrough",
    testInput: {
      nik: "0000000000000000", name: "IDMETA STATUS TEST", dateOfBirth: "1990-01-01",
      selfieImage: process.env.STATUS_TEST_SELFIE, // base64 photo; skipped until this is set
    },
  },
  {
    plan: "dukcapil_full",
    code: "DUKCAPIL_FULL",
    name: "Dukcapil Full verification",
    endpoint: "/api/v3/verifications/indonesia/dukcapil-full-passthrough",
    testInput: {
      nik: "0000000000000000", name: "IDMETA STATUS TEST", dateOfBirth: "1990-01-01",
      selfieImage: process.env.STATUS_TEST_SELFIE, // base64 photo; skipped until this is set
    },
  },
  {
    plan: "idn_npwp_validation",
    code: "NPWP",
    name: "NPWP verification",
    endpoint: "/api/v3/verifications/indonesia/npwp-validation-passthrough",
    testInput: { npwp: "000000000000000" },
  },
  {
    plan: "nib_verification",
    code: "NIB",
    name: "NIB verification",
    endpoint: "/api/v3/verifications/indonesia/nib-verification-passthrough",
    testInput: { nib: "0000000000000", npwp: "000000000000000" },
  },
  {
    plan: "idn_name_identification_by_nik",
    code: "NIK_NAME",
    name: "Name by NIK verification",
    endpoint: "/api/v3/verifications/indonesia/name-identification-by-nik-passthrough",
    testInput: { nik: "0000000000000000", name: "IDMETA STATUS TEST" },
  },
  {
    plan: "idn_income_verification",
    code: "ID_INCOME",
    name: "Indonesian income verification",
    endpoint: "/api/v3/verifications/indonesia/income-verification-passthrough",
    testInput: { nik: "0000000000000000" },
  },
];

const AU_SOURCES = [
  {
    plan: "australia_passport",
    code: "AU_PASSPORT",
    name: "Australian passport verification",
    endpoint: "/api/v3/verifications/australia-passport-passthrough",
    testInput: { familyName: "Smith", givenName: "Jordan", dob: "1990-03-15", gender: "M", travelDocumentNumber: "PA1234567" },
  },
  {
    plan: "australia_visa",
    code: "AU_VISA",
    name: "Australian visa verification",
    endpoint: "/api/v3/verifications/australia-visa-passthrough",
    testInput: { familyName: "Smith", givenName: "Jordan", dob: "1990-03-15", passportNumber: "PA1234567", countryOfIssue: "AUS" },
  },
  {
    plan: "australia_driver_license",
    code: "AU_DL",
    name: "Australian driver licence verification",
    endpoint: "/api/v3/verifications/australia-driver-license-passthrough",
    testInput: {
      familyName: "Smith", givenName: "Jordan", dob: "1990-03-15",
      cardNumber: "HC123456789", licenceNumber: "12345678", stateOfIssue: "NSW",
    },
  },
  {
    plan: "australia_medicare_card",
    code: "AU_MEDICARE",
    name: "Australian Medicare card verification",
    endpoint: "/api/v3/verifications/australia-medicare-card-passthrough",
    testInput: {
      name1: "Jordan Smith", dob: "1990-03-15", cardType: "G", cardNumber: "1234567890",
      cardExpiry: "2030-12-31", individualReferenceNumber: "1",
    },
  },
  {
    plan: "australia_centrelink_card",
    code: "AU_CENTRELINK",
    name: "Australian Centrelink card verification",
    endpoint: "/api/v3/verifications/australia-centrelink-card-passthrough",
    testInput: {
      name: "Jordan Smith", dob: "1990-03-15", cardType: "PCC",
      cardExpiry: "2030-03-15", customerReferenceNumber: "123456789X",
    },
  },
  {
    plan: "australia_immigration",
    code: "AU_IMMI",
    name: "Australian ImmiCard verification",
    endpoint: "/api/v3/verifications/australia-immigration-passthrough",
    testInput: { familyName: "Smith", givenName: "Jordan", dob: "1990-03-15", immigrationCardNumber: "ABC123456" },
  },
  {
    plan: "australia_citizenship_certificate",
    code: "AU_CITIZENSHIP",
    name: "Australian citizenship certificate verification",
    endpoint: "/api/v3/verifications/australia-citizenship-certificate-passthrough",
    testInput: { familyName: "Smith", givenName: "Jordan", dob: "1990-03-15", certificateNumber: "123456789" },
  },
  {
    plan: "australia_birth_certificate",
    code: "AU_BIRTH",
    name: "Australian birth certificate verification",
    endpoint: "/api/v3/verifications/australia-birth-certificate-passthrough",
    testInput: {
      familyName: "Smith", givenName: "Jordan", dob: "1990-03-15",
      registrationNumber: "123456", registrationState: "NSW",
      registrationDate: "1990-03-20", certificateNumber: "987654321",
    },
  },
  {
    plan: "australia_death_certificate",
    code: "AU_DEATH",
    name: "Australian death certificate verification",
    endpoint: "/api/v3/verifications/australia-death-certificate-passthrough",
    testInput: {
      familyName: "Smith", givenName: "Jordan", doe: "2020-03-15",
      registrationNumber: "123456", registrationState: "NSW",
      registrationDate: "2020-06-15", certificateNumber: "987654321",
    },
  },
  {
    plan: "australia_marriage_certificate",
    code: "AU_MARRIAGE",
    name: "Australian marriage certificate verification",
    endpoint: "/api/v3/verifications/australia-marriage-certificate-passthrough",
    testInput: {
      brideFamilyName: "Smith", brideGivenName: "Jordan",
      groomFamilyName: "Jones", groomGivenName: "Alex", doe: "2018-03-15",
      registrationNumber: "123456", registrationState: "NSW",
      registrationDate: "2018-08-25", certificateNumber: "987654321",
    },
  },
  {
    plan: "australia_change_of_name_certificate",
    code: "AU_NAME_CHANGE",
    name: "Australian change of name certificate verification",
    endpoint: "/api/v3/verifications/australia-change-of-name-certificate-passthrough",
    testInput: {
      familyName: "Smith", givenName: "Jordan", newFamilyName: "Jones", newGivenName: "Alex",
      dob: "1990-03-15",
      registrationNumber: "123456", registrationState: "NSW",
      registrationDate: "2015-01-10", certificateNumber: "987654321",
    },
  },
  {
    plan: "australia_asic_misc",
    code: "AU_ASIC",
    name: "Australian ASIC/MSIC card verification",
    endpoint: "/api/v3/verifications/australia-asic-misc-passthrough",
    testInput: {
      fullName: "Jordan Smith", dob: "1990-03-15", cardType: "ASIC",
      cardNumber: "1234567890", cardExpiry: "2030-12",
    },
  },
  {
    plan: "australia_aec",
    code: "AU_AEC",
    name: "Australian electoral roll (AEC) verification",
    endpoint: "/api/v3/verifications/australia-aec-passthrough",
    testInput: { familyName: "Smith", givenName: "Jordan", dob: "1990-03-15", enrolmentNumber: "123456789" },
  },
];

// One flat list, with the category's title added to each source.
// auto: true = checked by the scheduler. false = never called, an admin changes the status by hand.
export const SOURCES = [
  ...PH_SOURCES.map((source) => ({ ...source, group: "Philippine government sources", auto: true })),
  ...ID_SOURCES.map((source) => ({ ...source, group: "Indonesian government sources", auto: false })),
  ...AU_SOURCES.map((source) => ({ ...source, group: "Australian government sources", auto: false })),
];
