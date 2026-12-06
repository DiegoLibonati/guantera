import type { JSX } from "react";

import { texts } from "@/constants/texts";

import "@/components/ProfileSkeleton/ProfileSkeleton.css";

const ProfileSkeleton = (): JSX.Element => (
  <div role="status" className="profile-skeleton">
    <span className="visually-hidden">{texts.loading}</span>
    <div aria-hidden="true" className="profile-skeleton__blocks">
      <div className="profile-skeleton__identity">
        <span className="profile-skeleton__avatar" />
        <span className="profile-skeleton__bar" />
      </div>
      <div className="profile-skeleton__card profile-skeleton__card--email">
        <span className="profile-skeleton__line profile-skeleton__line--title" />
        <span className="profile-skeleton__line" />
        <span className="profile-skeleton__line profile-skeleton__line--short" />
        <span className="profile-skeleton__action" />
      </div>
      <div className="profile-skeleton__card profile-skeleton__card--password">
        <span className="profile-skeleton__line profile-skeleton__line--title" />
        <span className="profile-skeleton__action" />
      </div>
    </div>
  </div>
);

export default ProfileSkeleton;
