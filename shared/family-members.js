export const familyMembersKey = 'kidbuddy.parent-family.v1';
export const familyMemberLimit = 8;

export const normalizeFamilyMembers = (members) => Array.isArray(members)
  ? [...new Set(members.filter((member) => typeof member === 'string').map((member) => member.trim()).filter(Boolean))]
  : [];

export const familyRoster = (role, members) => normalizeFamilyMembers([role, ...members]).slice(0, familyMemberLimit);

export function readFamilyMembers() {
  try {
    return normalizeFamilyMembers(JSON.parse(localStorage.getItem(familyMembersKey)));
  } catch {
    return [];
  }
}

export function saveFamilyMembers(members) {
  try {
    localStorage.setItem(familyMembersKey, JSON.stringify(members));
  } catch { /* The live demo can still sync within a single session. */ }
}
