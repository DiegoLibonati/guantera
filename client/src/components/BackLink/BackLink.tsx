import { Link } from "react-router";

import type { JSX } from "react";

import { texts } from "@/constants/texts";

import "@/components/BackLink/BackLink.css";

const BackLink = (): JSX.Element => (
  <Link to="/" className="action action--text back-link">
    <span aria-hidden="true">{texts.backArrow}</span>
    <span className="back-link__text">{texts.backToMyVehicles}</span>
  </Link>
);

export default BackLink;
