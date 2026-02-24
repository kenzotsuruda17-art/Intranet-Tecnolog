# Implementation Plan: Fix Sensitive Data Exposure Regression

## Overview

This implementation plan addresses the security regression by adding client-side sanitization to the `getAllUserProfiles()` function in AuthContext. The approach maintains performance while protecting sensitive user data through a pure sanitization function that filters data before it reaches any UI component.

## Tasks

- [x] 1. Create type definitions for PublicUserProfile
  - Add `PublicUserProfile` interface to AuthContext.tsx or a shared types file
  - Define interface with only public fields (uid, displayName, photoURL, email?, birthday?, department, position, role, managerUid, aboutMe, hierarchyLevel, orgLevel, onboarded)
  - Ensure TypeScript strict mode compatibility
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11_

- [x] 2. Implement birthday sanitization helper function
  - [x] 2.1 Create `sanitizeBirthday` function in AuthContext.tsx
    - Accept birthday string and hideBirthday flag as parameters
    - Return undefined if hideBirthday is true or birthday is null/undefined
    - Parse ISO date string and extract month and day
    - Format as MM-DD with zero-padding
    - Handle invalid date strings gracefully (return undefined)
    - _Requirements: 1.1, 1.2, 1.3_
  
  - [x] 2.2 Write property test for birthday sanitization
    - **Property 1: Birthday Format Sanitization**
    - **Validates: Requirements 1.1**
  
  - [x] 2.3 Write property test for birthday privacy flag
    - **Property 2: Birthday Privacy Flag Enforcement**
    - **Validates: Requirements 1.2**
  
  - [x] 2.4 Write unit tests for birthday edge cases
    - Test null birthday
    - Test undefined birthday
    - Test invalid date string
    - Test leap year dates
    - _Requirements: 1.3_

- [x] 3. Implement main sanitization function
  - [x] 3.1 Create `sanitizeUserProfile` function in AuthContext.tsx
    - Accept UserProfile as input, return PublicUserProfile
    - Create new object (do not mutate input)
    - Copy all essential fields (uid, displayName, photoURL, department, position, role, managerUid, aboutMe, hierarchyLevel, orgLevel, onboarded)
    - Apply birthday sanitization using helper function
    - Apply email privacy logic (remove if hideEmail is true)
    - Explicitly exclude all sensitive fields (behavioralProfile, admissionDate, teamsEmail, messagingToken, storagePath, twoFactorEnabled, sessionTimeoutMinutes, emailNotificationsEnabled, pushNotificationsEnabled)
    - Add try-catch for error handling with fallback to minimal safe profile
    - _Requirements: 1.1, 1.2, 1.4, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 4.1-4.11, 8.1, 8.2_
  
  - [x] 3.2 Write property test for email privacy flag
    - **Property 3: Email Privacy Flag Enforcement**
    - **Validates: Requirements 2.1, 2.2**
  
  - [x] 3.3 Write property test for sensitive fields removal
    - **Property 4: Sensitive Fields Removal**
    - **Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9**
  
  - [x] 3.4 Write property test for essential fields preservation
    - **Property 5: Essential Fields Preservation**
    - **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 4.11**
  
  - [x] 3.5 Write property test for data immutability
    - **Property 6: Data Immutability**
    - **Validates: Requirements 1.4, 2.3, 8.1**

- [x] 4. Checkpoint - Ensure sanitization tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Integrate sanitization into getAllUserProfiles
  - [x] 5.1 Modify getAllUserProfiles function in AuthContext.tsx
    - Update return type to `Promise<PublicUserProfile[]>`
    - Apply `sanitizeUserProfile` to each profile before returning
    - Use `.map(sanitizeUserProfile)` on the profiles array
    - Maintain existing Firestore query logic (no Cloud Functions)
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [x] 5.2 Write integration test for getAllUserProfiles
    - Mock Firestore response with full user profiles including sensitive fields
    - Call getAllUserProfiles
    - Verify returned profiles are sanitized (no sensitive fields)
    - Verify privacy flags are respected
    - _Requirements: 5.2_

- [x] 6. Update type references across codebase
  - [x] 6.1 Update components that consume getAllUserProfiles
    - Search for all usages of getAllUserProfiles in the codebase
    - Update type annotations from UserProfile[] to PublicUserProfile[]
    - Verify no code attempts to access sensitive fields
    - Update OrgChartPage.tsx, team pages, birthday pages, and any other consumers
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 6.2 Add TypeScript compilation check
    - Run `tsc --noEmit` to verify no type errors
    - Fix any type mismatches related to PublicUserProfile

- [x] 7. Final checkpoint - Verify functionality and performance
  - Ensure all tests pass, ask the user if questions arise.
  - Verify org chart page loads and displays correctly
  - Verify team pages load and display correctly
  - Verify birthday page loads and displays correctly
  - Check browser DevTools Network tab to confirm no Cloud Function calls
  - Measure performance of getAllUserProfiles (should be < 5ms overhead)
  - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

## Notes

- All tasks are required for comprehensive security coverage
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation
- Property tests validate universal correctness properties using fast-check library
- Unit tests validate specific examples and edge cases
- The sanitization function is pure (no side effects) for easy testing
- TypeScript strict mode ensures type safety and prevents accidental sensitive field exposure
