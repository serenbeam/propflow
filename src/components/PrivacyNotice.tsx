export function PrivacyNotice({ businessName }: { businessName: string }) {
  // Exact wording from D-20 / docs/security.md §1.
  return (
    <p className="text-xs text-gray-500">
      By submitting this form, you agree that {businessName} may contact you
      about this property using the contact details you provide.
    </p>
  );
}
