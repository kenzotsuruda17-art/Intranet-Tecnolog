# Design Document: Fix Sensitive Data Exposure Regression

## Overview

This design addresses a critical security regression where performance optimizations removed the sanitization layer protecting sensitive user data. The solution implements client-side sanitization in the `getAllUserProfiles()` function to maintain both security and performance.

The approach uses a pure function to transform user profile data, removing sensitive fields and respecting privacy flags before the data is consumed by any UI component. This ensures consistent protection across all pages while preserving the performance gains from direct Firestore queries.

## Architecture

### Current State (Vulnerable)

```
Firestore (userProfiles collection)
    ↓ (direct query)
AuthContext.getAllUserProfiles()
    ↓ (no sanitization)
UI Components (org chart, team pages, birthday pages)
    ↓
ALL FIELDS EXPOSED including sensitive data
```

### Target State (Secure)

```
Firestore (userProfiles collection)
    ↓ (direct query)
AuthContext.getAllUserProfiles()
    ↓ (sanitization applied)
sanitizeUserProfile() function
    ↓ (filtered data)
UI Components (org chart, team pages, birthday pages)
    ↓
ONLY PUBLIC FIELDS EXPOSED
```

### Design Principles

1. **Defense in Depth**: Sanitization at the data access layer protects all downstream consumers
2. **Performance Preservation**: Client-side filtering maintains direct Firestore query performance
3. **Immutability**: Original Firestore data remains unchanged
4. **Consistency**: Single sanitization function ensures uniform protection
5. **Privacy by Default**: Sensitive fields removed unless explicitly allowed

## Components and Interfaces

### 1. Sanitization Function

**Location**: `src/context/AuthContext.tsx`

**Function Signature**:
```typescript
function sanitizeUserProfile(profile: UserProfile): PublicUserProfile
```

**Input**: Full `UserProfile` object from Firestore

**Output**: `PublicUserProfile` object with sensitive fields removed

**Behavior**:
- Remove all sensitive fields (behavioralProfile, admissionDate, teamsEmail, messagingToken, storagePath, twoFactorEnabled, sessionTimeoutMinutes, emailNotificationsEnabled, pushNotificationsEnabled)
- Format birthday to MM-DD (no year) unless hideBirthday is true
- Remove email if hideEmail is true
- Preserve all essential fields (uid, displayName, photoURL, department, position, role, managerUid, aboutMe, hierarchyLevel, orgLevel, onboarded)

### 2. Modified getAllUserProfiles Function

**Location**: `src/context/AuthContext.tsx`

**Current Implementation**:
```typescript
const getAllUserProfiles = useCallback(async (): Promise<UserProfile[]> => {
  const profilesSnapshot = await getDocs(collection(db, 'userProfiles'));
  return profilesSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
}, []);
```

**New Implementation**:
```typescript
const getAllUserProfiles = useCallback(async (): Promise<PublicUserProfile[]> => {
  const profilesSnapshot = await getDocs(collection(db, 'userProfiles'));
  const profiles = profilesSnapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile));
  return profiles.map(sanitizeUserProfile);
}, []);
```

### 3. Type Definitions

**PublicUserProfile Interface**:
```typescript
interface PublicUserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  email?: string; // Only if hideEmail is false
  birthday?: string; // MM-DD format only, omitted if hideBirthday is true
  department?: string;
  position?: string;
  role: 'user' | 'admin';
  managerUid?: string;
  aboutMe?: string;
  hierarchyLevel?: number;
  orgLevel?: number;
  onboarded?: boolean;
}
```

## Data Models

### UserProfile (Firestore Document)

**Collection**: `userProfiles`

**Full Schema** (includes sensitive fields):
```typescript
interface UserProfile {
  // Essential fields (public)
  uid: string;
  displayName: string;
  photoURL?: string;
  department?: string;
  position?: string;
  role: 'user' | 'admin';
  managerUid?: string;
  aboutMe?: string;
  hierarchyLevel?: number;
  orgLevel?: number;
  onboarded?: boolean;
  
  // Privacy-controlled fields
  email?: string;
  hideEmail?: boolean;
  birthday?: string; // ISO format with year
  hideBirthday?: boolean;
  
  // Sensitive fields (must be removed)
  behavioralProfile?: any;
  admissionDate?: string;
  teamsEmail?: string;
  messagingToken?: string;
  storagePath?: string;
  twoFactorEnabled?: boolean;
  sessionTimeoutMinutes?: number;
  emailNotificationsEnabled?: boolean;
  pushNotificationsEnabled?: boolean;
}
```

### PublicUserProfile (Sanitized Output)

**Usage**: Returned by `getAllUserProfiles()` and consumed by all UI components

**Schema**:
```typescript
interface PublicUserProfile {
  uid: string;
  displayName: string;
  photoURL?: string;
  email?: string; // Conditional on hideEmail
  birthday?: string; // MM-DD format, conditional on hideBirthday
  department?: string;
  position?: string;
  role: 'user' | 'admin';
  managerUid?: string;
  aboutMe?: string;
  hierarchyLevel?: number;
  orgLevel?: number;
  onboarded?: boolean;
}
```

### Birthday Format Transformation

**Input**: `"1990-05-15"` (ISO format with year)

**Output**: `"05-15"` (MM-DD format without year)

**Algorithm**:
```typescript
function sanitizeBirthday(birthday: string | undefined, hideBirthday: boolean | undefined): string | undefined {
  if (hideBirthday || !birthday) {
    return undefined;
  }
  
  const date = new Date(birthday);
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month}-${day}`;
}
```

## Correctness Properties


A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Birthday Format Sanitization

*For any* user profile with a birthday field and hideBirthday set to false or undefined, sanitizing the profile should produce a birthday string in MM-DD format without the year.

**Validates: Requirements 1.1**

### Property 2: Birthday Privacy Flag Enforcement

*For any* user profile with hideBirthday set to true, sanitizing the profile should result in the birthday field being undefined in the output.

**Validates: Requirements 1.2**

### Property 3: Email Privacy Flag Enforcement

*For any* user profile, if hideEmail is true then the sanitized profile should have email undefined, and if hideEmail is false or undefined then the sanitized profile should preserve the email field.

**Validates: Requirements 2.1, 2.2**

### Property 4: Sensitive Fields Removal

*For any* user profile, sanitizing the profile should remove all sensitive fields: behavioralProfile, admissionDate, teamsEmail, messagingToken, storagePath, twoFactorEnabled, sessionTimeoutMinutes, emailNotificationsEnabled, and pushNotificationsEnabled.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9**

### Property 5: Essential Fields Preservation

*For any* user profile, sanitizing the profile should preserve all essential fields: uid, displayName, photoURL, department, position, role, managerUid, aboutMe, hierarchyLevel, orgLevel, and onboarded.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11**

### Property 6: Data Immutability

*For any* user profile object, sanitizing the profile should not modify the original object - all transformations should occur on a new object.

**Validates: Requirements 1.4, 2.3, 8.1**

## Error Handling

### Null and Undefined Handling

**Birthday Field**:
- If `birthday` is `null` or `undefined`, return `undefined` (no error)
- If `birthday` is an invalid date string, return `undefined` (graceful degradation)

**Email Field**:
- If `email` is `null` or `undefined`, return `undefined` (no error)
- If `hideEmail` is `undefined`, treat as `false` (default to showing email if present)

**Privacy Flags**:
- If `hideEmail` is `undefined`, treat as `false`
- If `hideBirthday` is `undefined`, treat as `false`

### Malformed Data

**Strategy**: Defensive programming with fallbacks

```typescript
function sanitizeUserProfile(profile: UserProfile): PublicUserProfile {
  try {
    // Sanitization logic with null checks
  } catch (error) {
    console.error('Error sanitizing profile:', error);
    // Return minimal safe profile
    return {
      uid: profile.uid,
      displayName: profile.displayName || 'Unknown User',
      role: profile.role || 'user'
    };
  }
}
```

### Type Safety

**TypeScript Enforcement**:
- Use strict type checking to prevent sensitive fields from being accidentally included
- Define `PublicUserProfile` interface explicitly without sensitive fields
- Use type guards to ensure only allowed fields are copied

## Testing Strategy

### Dual Testing Approach

This feature requires both unit tests and property-based tests for comprehensive coverage:

**Unit Tests**: Focus on specific examples and edge cases
- Test specific birthday formats (ISO dates, various years)
- Test null/undefined birthday handling
- Test null/undefined email handling
- Test privacy flags with specific values
- Test integration with getAllUserProfiles function

**Property Tests**: Verify universal properties across all inputs
- Generate random user profiles with various field combinations
- Verify birthday format transformation for all valid dates
- Verify privacy flags work for all possible user profiles
- Verify sensitive fields are always removed
- Verify essential fields are always preserved
- Verify immutability for all input objects

### Property-Based Testing Configuration

**Library**: Use `fast-check` for TypeScript property-based testing

**Configuration**:
- Minimum 100 iterations per property test
- Each test tagged with: `Feature: fix-sensitive-data-exposure-regression, Property {N}: {description}`

**Test Structure**:
```typescript
import fc from 'fast-check';

describe('sanitizeUserProfile', () => {
  it('Property 1: Birthday Format Sanitization', () => {
    // Feature: fix-sensitive-data-exposure-regression, Property 1: Birthday Format Sanitization
    fc.assert(
      fc.property(
        fc.record({
          uid: fc.string(),
          displayName: fc.string(),
          birthday: fc.date().map(d => d.toISOString().split('T')[0]),
          hideBirthday: fc.constant(false),
          role: fc.constantFrom('user', 'admin')
        }),
        (profile) => {
          const sanitized = sanitizeUserProfile(profile as UserProfile);
          if (sanitized.birthday) {
            expect(sanitized.birthday).toMatch(/^\d{2}-\d{2}$/);
            expect(sanitized.birthday).not.toContain(profile.birthday.split('-')[0]);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
```

### Integration Testing

**Pages to Verify**:
1. Org Chart Page - verify user cards show sanitized data
2. Team Pages - verify team member lists show sanitized data
3. Birthday Pages - verify birthdays show MM-DD format
4. Any other pages using `getAllUserProfiles()`

**Manual Verification Checklist**:
- [ ] Birthday shows as MM-DD (no year visible)
- [ ] Email hidden when hideEmail=true
- [ ] Birthday hidden when hideBirthday=true
- [ ] No sensitive fields visible in browser DevTools
- [ ] Org chart renders correctly
- [ ] Team pages render correctly
- [ ] Birthday page renders correctly
- [ ] Page load performance maintained

### Performance Testing

**Baseline**: Current optimized version with direct Firestore queries

**Target**: No performance degradation (< 5ms additional processing time)

**Measurement**:
```typescript
const start = performance.now();
const profiles = await getAllUserProfiles();
const end = performance.now();
console.log(`getAllUserProfiles took ${end - start}ms`);
```

**Expected**: Sanitization adds minimal overhead (< 5ms for 100 profiles)
