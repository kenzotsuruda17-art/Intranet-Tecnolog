# Requirements Document

## Introduction

This specification addresses a critical security regression introduced during performance optimization. The optimization replaced Cloud Function calls with direct Firestore queries in `getAllUserProfiles()`, which inadvertently removed the sanitization layer that protected sensitive user data. This regression exposes full birthdays (with year), emails regardless of privacy settings, and other sensitive fields to all authenticated users.

## Glossary

- **System**: The user profile data access and sanitization system
- **Sanitization**: The process of removing or masking sensitive fields from user profile data
- **Privacy_Flags**: User-controlled settings (hideEmail, hideBirthday) that control data visibility
- **Public_Profile**: User profile data that is safe to expose to all authenticated users
- **Sensitive_Fields**: Data fields that should not be exposed in public profiles (full birthday with year, email when opted out, behavioral data, tokens, etc.)
- **Client_Side_Sanitization**: Data filtering performed in the frontend application before displaying user profiles

## Requirements

### Requirement 1: Birthday Sanitization

**User Story:** As a user, I want my birthday year to be hidden from other users, so that my age and identity information remain private.

#### Acceptance Criteria

1. WHEN a user profile is retrieved, THE System SHALL format the birthday as MM-DD without the year
2. WHEN a user has set hideBirthday to true, THE System SHALL completely remove the birthday field from the public profile
3. WHEN a birthday field is null or undefined, THE System SHALL handle it gracefully without errors
4. THE System SHALL preserve the original birthday data in Firestore (no data modification at storage level)

### Requirement 2: Email Privacy Protection

**User Story:** As a user, I want to control whether my email is visible to others, so that I can prevent unwanted contact and phishing attempts.

#### Acceptance Criteria

1. WHEN a user has set hideEmail to true, THE System SHALL remove the email field from the public profile
2. WHEN a user has set hideEmail to false or undefined, THE System SHALL include the email in the public profile
3. THE System SHALL preserve the original email data in Firestore (no data modification at storage level)

### Requirement 3: Sensitive Field Removal

**User Story:** As a security administrator, I want sensitive system fields removed from public profiles, so that internal data and security tokens are not exposed.

#### Acceptance Criteria

1. THE System SHALL remove behavioralProfile from all public profiles
2. THE System SHALL remove admissionDate from all public profiles
3. THE System SHALL remove teamsEmail from all public profiles
4. THE System SHALL remove messagingToken from all public profiles
5. THE System SHALL remove storagePath from all public profiles
6. THE System SHALL remove twoFactorEnabled from all public profiles
7. THE System SHALL remove sessionTimeoutMinutes from all public profiles
8. THE System SHALL remove emailNotificationsEnabled from all public profiles
9. THE System SHALL remove pushNotificationsEnabled from all public profiles

### Requirement 4: Essential Field Preservation

**User Story:** As a user, I want essential profile information to remain visible, so that org charts, team pages, and collaboration features continue to work.

#### Acceptance Criteria

1. THE System SHALL preserve uid in all public profiles
2. THE System SHALL preserve displayName in all public profiles
3. THE System SHALL preserve photoURL in all public profiles
4. THE System SHALL preserve department in all public profiles
5. THE System SHALL preserve position in all public profiles
6. THE System SHALL preserve role in all public profiles
7. THE System SHALL preserve managerUid in all public profiles
8. THE System SHALL preserve aboutMe in all public profiles
9. THE System SHALL preserve hierarchyLevel in all public profiles
10. THE System SHALL preserve orgLevel in all public profiles
11. THE System SHALL preserve onboarded in all public profiles

### Requirement 5: Client-Side Sanitization Implementation

**User Story:** As a developer, I want sanitization to occur on the client side, so that we maintain the performance gains from direct Firestore queries.

#### Acceptance Criteria

1. THE System SHALL implement sanitization in the AuthContext.tsx getAllUserProfiles function
2. WHEN getAllUserProfiles is called, THE System SHALL apply sanitization before returning user profiles
3. THE System SHALL NOT use Cloud Functions for sanitization (maintain performance)
4. THE System SHALL apply sanitization consistently across all code paths that access user profiles

### Requirement 6: Consistent Application

**User Story:** As a security administrator, I want sanitization applied everywhere user profiles are accessed, so that there are no data leakage paths.

#### Acceptance Criteria

1. THE System SHALL sanitize user profiles in all pages that use getAllUserProfiles
2. THE System SHALL sanitize user profiles in org chart views
3. THE System SHALL sanitize user profiles in team pages
4. THE System SHALL sanitize user profiles in birthday pages
5. WHEN new pages are added that access user profiles, THE System SHALL apply the same sanitization logic

### Requirement 7: Functional Preservation

**User Story:** As a user, I want all existing features to continue working after the security fix, so that my workflow is not disrupted.

#### Acceptance Criteria

1. WHEN viewing the org chart, THE System SHALL display all user cards with sanitized data
2. WHEN viewing team pages, THE System SHALL display team members with sanitized data
3. WHEN viewing birthday pages, THE System SHALL display birthdays in MM-DD format (respecting privacy flags)
4. THE System SHALL maintain the same page load performance as the optimized version
5. THE System SHALL NOT reintroduce Cloud Function calls for profile data retrieval

### Requirement 8: Data Integrity

**User Story:** As a system administrator, I want the original user data to remain unchanged in Firestore, so that sanitization is reversible and data is not lost.

#### Acceptance Criteria

1. THE System SHALL NOT modify user profile documents in Firestore during sanitization
2. THE System SHALL only transform data in memory during retrieval
3. WHEN admin functions need full user data, THE System SHALL provide access to unsanitized data with proper authorization checks
