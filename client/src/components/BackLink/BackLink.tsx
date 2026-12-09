import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";

import type { JSX } from "react";

import Icon from "@/components/Icon/Icon";

import { texts } from "@/constants/texts";

import "@/components/BackLink/BackLink.css";

const BackLink = (): JSX.Element => (
  <Link to="/vehicles" className="action action--text back-link">
    <Icon icon={ArrowLeft} size="control" className="action__icon" />
    {texts.backToMyVehicles}
  </Link>
);

export default BackLink;
