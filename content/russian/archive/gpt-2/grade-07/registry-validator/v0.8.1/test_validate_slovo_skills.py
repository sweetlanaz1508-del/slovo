import unittest
from validate_slovo_skills import validate

def valid_skill(code="RU7-DRAFT-001", status="PILOT_DRAFT"):
    return {
        "draftCode": code, "globalSkillId": None, "subject": "Русский язык",
        "grade": "7", "normativeRef": ["ФРП-2025:RU7:4.1"],
        "topic": "Причастие: распознавание", "microAction": ["Распознаёт причастие в контексте"],
        "prerequisiteCodes": ["RU7-PREREQ-PARTS-OF-SPEECH"],
        "diagnosticItemId": ["PROPOSED.RU7-DIAG-001-A-Q01"],
        "criterion": ["Верно классифицирует форму и объясняет признак"],
        "errorCode": ["RU7-ERR-001-ADJECTIVE-CONFUSION"],
        "remediationRoute": ["Контрастные контексты и повторная классификация"],
        "retestRule": "Новая выборка из 8 форм после 2–3 учебных шагов",
        "transferTaskId": ["RU7-TRANSFER-001-01"], "status": status,
    }

class RegistryValidatorTests(unittest.TestCase):
    def payload(self, skills=None):
        return {"schemaVersion": "1.1", "skills": [valid_skill()] if skills is None else skills}
    def test_valid_pilot_draft(self):
        self.assertEqual(validate(self.payload()), [])
    def test_schema_version_required(self):
        p=self.payload(); p["schemaVersion"]="1.0"
        self.assertTrue(any("schemaVersion" in e for e in validate(p)))
    def test_root_must_be_object(self):
        self.assertIn("root: expected object", validate([]))
    def test_skills_must_be_array(self):
        self.assertTrue(any("root.skills" in e for e in validate({"schemaVersion":"1.1","skills":{}})))
    def test_record_must_be_object(self):
        self.assertTrue(any("expected object" in e for e in validate(self.payload([7]))))
    def test_all_contract_fields_required(self):
        s=valid_skill(); del s["prerequisiteCodes"]
        self.assertTrue(any("prerequisiteCodes: missing" in e for e in validate(self.payload([s]))))
    def test_wrong_field_type(self):
        s=valid_skill(); s["grade"]=7
        self.assertTrue(any("grade: wrong type" in e for e in validate(self.payload([s]))))
    def test_empty_list_allowed_for_partial_draft(self):
        s=valid_skill(); s["normativeRef"]=[]; s["transferTaskId"]=[]
        self.assertEqual(validate(self.payload([s])), [])
    def test_empty_list_entry_rejected(self):
        s=valid_skill(); s["microAction"]=[""]
        self.assertTrue(any("microAction" in e for e in validate(self.payload([s]))))
    def test_invalid_draft_code(self):
        s=valid_skill(); s["draftCode"]="RU7-001"
        self.assertTrue(any("invalid format" in e for e in validate(self.payload([s]))))
    def test_duplicate_draft_code(self):
        self.assertTrue(any("duplicate RU7-DRAFT-001" in e for e in validate(self.payload([valid_skill(),valid_skill()]))))


    def test_diagnostic_id_requires_proposed_prefix(self):
        s=valid_skill(); s["diagnosticItemId"]=["RU7-DIAG-001-A-Q01"]
        self.assertTrue(any("invalid local ID format" in e for e in validate(self.payload([s]))))

    def test_invalid_diagnostic_item_id_format(self):
        s=valid_skill(); s["diagnosticItemId"]=["ITEM-1"]
        self.assertTrue(any("invalid local ID format" in e for e in validate(self.payload([s]))))
    def test_duplicate_item_id(self):
        s2=valid_skill("RU7-DRAFT-002"); s2["diagnosticItemId"]=["PROPOSED.RU7-DIAG-001-A-Q01"]
        self.assertTrue(any("duplicate PROPOSED.RU7-DIAG-001-A-Q01" in e for e in validate(self.payload([valid_skill(),s2]))))
    def test_duplicate_error_code(self):
        s2=valid_skill("RU7-DRAFT-002"); s2["errorCode"]=["RU7-ERR-001-ADJECTIVE-CONFUSION"]
        self.assertTrue(any("duplicate RU7-ERR-001-ADJECTIVE-CONFUSION" in e for e in validate(self.payload([valid_skill(),s2]))))
    def test_unknown_status(self):
        s=valid_skill(); s["status"]="APPROVED"
        self.assertTrue(any("unsupported value" in e for e in validate(self.payload([s]))))
    def test_verified_requires_global_id(self):
        self.assertTrue(any("VERIFIED requires globalSkillId" in e for e in validate(self.payload([valid_skill(status="VERIFIED")]))))
    def test_verified_requires_full_lists(self):
        s=valid_skill(status="VERIFIED"); s["globalSkillId"]="RU.PARTICIPLE.RECOGNIZE"; s["transferTaskId"]=[]
        self.assertTrue(any("VERIFIED requires transferTaskId" in e for e in validate(self.payload([s]))))
    def test_verified_complete(self):
        s=valid_skill(status="VERIFIED"); s["globalSkillId"]="RU.PARTICIPLE.RECOGNIZE"
        self.assertEqual(validate(self.payload([s])), [])

if __name__ == "__main__":
    unittest.main()
