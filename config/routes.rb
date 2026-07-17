Rails.application.routes.draw do
  get "up" => "rails/health#show", as: :rails_health_check

  # Auth — POST/DELETE can't be triggered by browser navigation, no constraint needed
  post   "/login",  to: "sessions#create"
  delete "/logout", to: "sessions#destroy"

  # JSON API routes — constraint ensures browser refreshes (Accept: text/html) fall
  # through to the React SPA catch-all instead of matching these routes.
  scope constraints: ->(req) { req.format.json? || req.xhr? } do
    get "/me",        to: "me#show"
    get "/dashboard", to: "dashboard#show"

    resources :profiles, only: %i[index show create update destroy] do
      member do
        patch :archive
        get :matched_jobs
      end
    end

    resources :jobs, only: %i[index show create update destroy]

    resources :applications, controller: "job_applications", only: %i[index show create update destroy] do
      member do
        post :generate_resume
        post :generate_cover_letter
      end
    end
  end

  # Download must be outside the JSON constraint — browser GET has Accept: text/html
  get "applications/:id/download/:doc",
      to: "job_applications#download",
      as: :download_application

  # React SPA catch-all — must be last
  get "*path", to: "pages#index", constraints: ->(req) { !req.xhr? && req.format.html? }
  root to: "pages#index"
end
