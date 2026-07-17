class AddLinkedinGithubProjectsToProfiles < ActiveRecord::Migration[8.1]
  def change
    add_column :profiles, :linkedin_url, :string, default: ""
    add_column :profiles, :github_url, :string, default: ""
    add_column :profiles, :projects, :jsonb, default: []
  end
end
