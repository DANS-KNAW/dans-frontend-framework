import { createApi, fetchBaseQuery, retry } from "@reduxjs/toolkit/query/react";
import type { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { setMetadataSubmitStatus } from "./submitSlice";
import { setFormDisabled } from "../../deposit/depositSlice";
import { type Target, setFormAction } from "@dans-framework/user-auth";
import moment from "moment";
import { enqueueSnackbar  } from "notistack";
import { formatFormData } from "./submitHelpers";
import { getUser } from "@dans-framework/utils/user";
import i18n from "i18next";

const MAX_RETRIES = 5;
const SILENT_RETRIES = 2;

const getDelay = (attempt: number) =>
  Math.round((Math.random() + 0.4) * (300 << Math.min(attempt, 5)));

const backoff = async (attempt: number) => {
  const delay = getDelay(attempt);
  const showSnackbar = attempt > SILENT_RETRIES;
  const key = `retry-${attempt}`;

  if (showSnackbar) {
    enqueueSnackbar(
      i18n.t("retryAttempt", {
        ns: "submit",
        attempt: attempt - SILENT_RETRIES,
      }),
      { 
        key, 
        variant: "countDown", 
        autoHideDuration: delay,
        preventDuplicate: true,
        endsAt: Date.now() + delay,
      },
    );
  }

  await new Promise((resolve) => setTimeout(resolve, delay));
};

const staggeredBaseQuery = retry(fetchBaseQuery({ baseUrl: `${import.meta.env.VITE_PACKAGING_TARGET}` }), {
  maxRetries: MAX_RETRIES,
  backoff,
});

export const submitApi = createApi({
  reducerPath: "submitApi",
  baseQuery: staggeredBaseQuery,
  tagTypes: ["Forms"],
  endpoints: (build) => ({
    submitData: build.mutation({
      query: ({ actionType, id, metadata, config, files }) => {
        const user = getUser(); 
        // format data
        const data = formatFormData(id, metadata, files, config.formTitle);

        // format headers
        const headers = {
          Authorization: `Bearer ${config.submitKey || user?.access_token}`,
          "user-id": user?.profile.sub,
          "auth-env-name": config.target?.envName,
          "assistant-config-name": config.target?.configName,
          "targets-credentials": JSON.stringify(
            config.targetCredentials.map((t: Target) => ({
              "target-repo-name": t.repo,
              credentials: {
                username: t.auth,
                password: Object.assign(
                  {},
                  ...config.targetCredentials.map((t: Target) => ({
                    [t.authKey]: user?.profile[t.authKey],
                  })),
                )[t.authKey],
              },
            })),
          ),
        };

        // log for dev
        if(!import.meta.env.PROD) {
          console.log("Submit req headers:");
          console.log(headers);
          console.log("Submit metadata:");
          console.log(data);
        }

        const submitUrl = `dataset/${
          actionType === "save" 
          ? "DRAFT" 
          : actionType === "resubmit" 
          ? "RESUBMIT" 
          : actionType === "saveResubmit" 
          ? "DRAFT-RESUBMIT" 
          : "SUBMIT"}`;

        return {
          url: `inbox/${submitUrl}`,
          method: "POST",
          headers: headers,
          body: data,
        };
      },
      invalidatesTags: (_res, _err, arg) => [{ type: "Forms", id: arg.id }],
      // Use onQueryStarted instead of transformResponse/transformErrorResponse for dispatching
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          
          // Dispatch success actions
          dispatch(
            setMetadataSubmitStatus(
              arg.actionType === "save" || arg.actionType === "saveResubmit" ? "saved" : "submitted",
            ),
          );
          
          if (arg.actionType === "save" && !arg.autoSave) {
            // show notice and enable form again after successful save
            enqueueSnackbar(
              i18n.t(arg.files.length === 0 ? "saveSuccess" : "saveFileSuccess", {
                ns: "submit",
                dateTime: moment().format("D-M-YYYY @ HH:mm"),
              }),
              {
                variant: "success",
              },
            );
          }
        } catch (err: any) {
          // Handle error case
          const error = err.error as FetchBaseQueryError;
          
          // flag submit as failed
          dispatch(setMetadataSubmitStatus("error"));
          // enable form again, so user can try and resubmit
          dispatch(setFormDisabled(false));
          
          // You can still access the error for additional handling if needed
          console.error("Submit error:", error);
        }
      },
      // Keep transformErrorResponse if you need to transform the error for the component
      transformErrorResponse: (response: FetchBaseQueryError) => {
        return {
          error: i18n.t("submit:submitMetadataError", {
            error: response.status === "FETCH_ERROR" 
              ? i18n.t("submit:serverConnectionError") 
              : response.status === 409 
              ? i18n.t("submit:serverConflictError")
              : response.status,
          }),
        };
      },
    }),
    fetchSavedMetadata: build.query({
      query: ({id}) => {
        const user = getUser(); 
        return ({
          url: `dataset/${id}`,
          headers: { 
            Authorization: `Bearer ${import.meta.env.VITE_PACKAGING_KEY || user?.access_token}`,
            Accept: "application/json",
            "assistant-config-name": import.meta.env.VITE_CONFIG_NAME,
          },
        });
      },
      keepUnusedDataFor: 0,
      providesTags: (_res, _err, id) => [{ type: "Forms", id }],
      transformResponse: (response: any) => {
        const modifiedResponse = {
          ...response,
          md: {
            ...response.md,
            "file-metadata":
              response.md["file-metadata"] ?
                response.md["file-metadata"].map((f: any) => ({
                  ...f,
                  // mark as previously submitted file
                  submittedFile: true,
                }))
              : [],
          },
        };
        return modifiedResponse;
      },
    }),
    fetchExternalMetadata: build.mutation({
      query: ({url, config}) => {
        const user = getUser(); 
        const headers = {
          Authorization: `Bearer ${config.submitKey || user?.access_token}`,
          "user-id": user?.profile.sub,
          "auth-env-name": config.target?.envName,
          "assistant-config-name": config.target?.configName,
          "targets-credentials": JSON.stringify(
            config.targetCredentials.map((t: Target) => ({
              "target-repo-name": t.repo,
              credentials: {
                username: t.auth,
                password: Object.assign(
                  {},
                  ...config.targetCredentials.map((t: Target) => ({
                    [t.authKey]: user?.profile[t.authKey],
                  })),
                )[t.authKey],
              },
            })),
          ),
        };
        return ({
          url: `${import.meta.env.VITE_PACKAGING_TARGET}/dataset/prefill/${encodeURI(url)}`,
          headers: headers,
          method: "POST",
        });
      },
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          // set form to resubmit mode
          dispatch(setFormAction({
            action: "resubmit",
            id: data["dataset-id"],
          }));
        } catch (err) {
          console.error("Fetch external metadata error:", err);
        }
      },
    }),
  }),
});

export const { useSubmitDataMutation, useFetchSavedMetadataQuery, useFetchExternalMetadataMutation } = submitApi;
