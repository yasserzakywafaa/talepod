import "./Page.scss";

import { CSSProperties, useEffect, useRef } from "react";
import { Box, Container, ContainerTypeMap } from "@mui/material";
import axios from "axios";
import LoaderSpinner, {
  LoaderComponentNameEnum,
} from "../Loader/LoaderSpinner";
import { darkBackground, parchment100 } from "src/application/shared/themes";

import APP_CONSTANTS from "src/application/shared/app_constants";
import ApplicationBar from "../ApplicationBar/ApplicationBar";
import Footer from "../Footer/Footer";
import { Notification } from "../Notification/Notification";
import { OverridableComponent } from "@mui/material/OverridableComponent";
import ScrollToTopButton from "../BackToTopButton/BackToTopButton";
import SwipeToRefresh from "./features/SwipeToRefresh/SwipeToRefresh";
import classNames from "classnames";
import END_POINTS from "src/application/shared/endpoints";
import { routes } from "src/application/routes";
import { consumePostAuthRedirect, saveReturnUrl } from "src/shared/utils/authReturn";
import { useApplicationContext } from "src/application/store/Provider";
import { useAppResolvedThemeMode } from "src/application/hooks/useAppResolvedThemeMode";
import { useLocation, useNavigate } from "react-router-dom";
import { trackEvent } from "src/shared/utils/ga4";
import { PageSeoConfig, usePageSeo } from "@yasserzakywafaa/client-core/web/seo";
import { MainLandmark } from "./MainLandmark";
import { ErrorBoundary } from "src/components/shared/ErrorBoundary";
import { usePrerenderHead } from "./usePrerenderHead";

export interface PageProps {
  title: string;
  className?: string;
  isLoading?: boolean;
  noIndex?: boolean;
  /** Provide for indexable public pages to emit canonical + hreflang + OG. */
  seo?: PageSeoConfig;
  style?: CSSProperties;
  swipeToRefresh?: boolean;
  children?: React.ReactNode;
  swipeDownToRefreshThreshold?: number;
  loaderComponentName?: LoaderComponentNameEnum | undefined;
  onRefresh?: () => Promise<void>;
  containerProps?: OverridableComponent<ContainerTypeMap<{}, "div">>;
  /** Extra head tags for the server-rendered HTML (after the page's own). */
  prerenderHead?: Array<[string, string]>;
}

/** Stable reference: usePageSeo lists it as an effect dependency. */
const getAppUrl = () => APP_CONSTANTS.APP_URL;

const Page = (params: PageProps) => {
  const {
    title,
    style,
    children,
    isLoading,
    noIndex = false,
    seo,
    className = "",
    containerProps = {},
    swipeToRefresh,
    loaderComponentName,
    swipeDownToRefreshThreshold,
    onRefresh,
  } = params;
  const {
    store: {
      state: { isFetching },
      setPreviousUrl,
    },
    manager: { handleSetAuthInfo },
  } = useApplicationContext();
  const resolvedThemeMode = useAppResolvedThemeMode();
  const location = useLocation();
  const navigate = useNavigate();
  const oauthReturnHandledRef = useRef(false);
  // handleSetAuthInfo is recreated on every render; keep the latest in a ref
  // so the OAuth effect below does not re-run (and cancel itself) mid-request.
  const handleSetAuthInfoRef = useRef(handleSetAuthInfo);
  handleSetAuthInfoRef.current = handleSetAuthInfo;

  // While the Google OAuth callback is being processed (the server lands us on
  // "/" with ?authStatus=success before we redirect to the saved return URL),
  // show the full-screen loader so the home page never flashes by. Mirrors the
  // handler's condition below so the spinner always clears once it navigates.
  const oauthParams = new URLSearchParams(location.search);
  const isHandlingOAuthReturn =
    oauthParams.get("authStatus") === "success" &&
    !!oauthParams.get("provider");

  const isPageLoading = isLoading || isFetching || isHandlingOAuthReturn;

  const pageClassNames = classNames({
    container: true,
    [className]: className,
  });

  useEffect(() => {
    // Update page color
    const themeColorMetaTag = document.getElementById("theme-color");
    themeColorMetaTag &&
      themeColorMetaTag.setAttribute(
        "content",
        resolvedThemeMode === "dark" ? "#14133E" : "#FAF4EA",
      );
  }, [resolvedThemeMode]);

  useEffect(() => {
    return () => {
      setPreviousUrl(location.pathname);
    };
  }, []);

  // Single source of truth for "where to send the user after auth": remember
  // the last real page they were on (auth/error routes and the OAuth callback
  // are skipped). Survives the Google redirect via sessionStorage.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("authStatus")) return;
    saveReturnUrl(location.pathname + location.search);
  }, [location.pathname, location.search]);

  usePrerenderHead(params);

  usePageSeo({
    title,
    noIndex,
    seo,
    getAppUrl,
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const authStatus = params.get("authStatus");
    const provider = params.get("provider");
    if (authStatus !== "success" || !provider) {
      oauthReturnHandledRef.current = false;
      return;
    }
    if (oauthReturnHandledRef.current) return;
    oauthReturnHandledRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const { data } = await axios.get(END_POINTS.AUTH.USER_INFO, {
          withCredentials: true,
        });
        if (cancelled) return;
        handleSetAuthInfoRef.current({
          isAuthenticated: true,
          user: data,
        });
        trackEvent("login", { method: provider });
        navigate(consumePostAuthRedirect(data), { replace: true });
      } catch {
        if (cancelled) return;
        navigate(routes.auth.login, { replace: true });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [location.search, navigate]);

  useEffect(() => {
    // Prevent scrolling while page is loading
    const htmlNode = document.getElementsByTagName("html")[0];
    if (isPageLoading) htmlNode.style.overflow = "hidden";
    else htmlNode.removeAttribute("style");
  }, [isPageLoading]);

  return (
    <>
      <Box
        className="gradient-background"
        sx={(theme) => ({
          background: darkBackground,
          ...theme.applyStyles("light", { background: parchment100 }),
        })}
      />
      <Container
        // maxWidth={false}
        style={style}
        className={pageClassNames}
        {...containerProps}
      >
        {swipeToRefresh && (
          <SwipeToRefresh
            threshold={swipeDownToRefreshThreshold}
            onRefresh={onRefresh}
          />
        )}

        <Notification />

        <ApplicationBar />

        <ScrollToTopButton />

        <MainLandmark>
          {/* A crash in the page's content keeps the header and footer. */}
          <ErrorBoundary resetKey={location.pathname}>{children}</ErrorBoundary>
        </MainLandmark>

        {isPageLoading && (
          <LoaderSpinner loaderComponentName={loaderComponentName} />
        )}

        <Footer />
      </Container>
    </>
  );
};

export default Page;
