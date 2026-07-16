class User < ApplicationRecord
  has_secure_password
  has_many :profiles, dependent: :destroy

  ROLES = %w[admin marketer].freeze
  STATUSES = %w[active inactive].freeze

  validates :email, presence: true, uniqueness: { case_sensitive: false }, format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :role, inclusion: { in: ROLES }
  validates :status, inclusion: { in: STATUSES }

  before_save { self.email = email.downcase }

  def admin?
    role == "admin"
  end

  def active?
    status == "active"
  end

  def full_name
    [first_name, last_name].compact.join(" ")
  end
end
