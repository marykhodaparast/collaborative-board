class Drawing < ApplicationRecord
  belongs_to :page

  VALID_TOOLS = %w[pen eraser rectangle circle text].freeze

  validates :nickname, presence: true, length: { maximum: 30 }
  validates :tool, inclusion: { in: VALID_TOOLS }
  validates :color, format: { with: /\A#[0-9A-Fa-f]{6}\z/ }
  validates :stroke_width,
          numericality: {
            only_integer: true,
            greater_than_or_equal_to: 1,
            less_than_or_equal_to: 20
          }

  validates :data, presence: true
  validate :valid_points_data

  private

  def valid_points_data
  parsed_data = JSON.parse(data)

  unless parsed_data.is_a?(Hash)
    errors.add(:data, "must contain valid JSON object")
    return
  end

  if tool == "text"
    text = parsed_data["text"]

    unless text.is_a?(String) &&
           text.strip.present? &&
           text.length <= 200
      errors.add(:data, "must contain text between 1 and 200 characters")
      return
    end
  end


  unless parsed_data.is_a?(Hash)
    errors.add(:data, "must contain valid JSON object")
    return
  end

  points = parsed_data["points"]

  unless points.is_a?(Array) && points.any? && points.size <= 5000
    errors.add(:data, "must contain between 1 and 5000 points")
    return
  end

  points.each do |point|
    unless point.is_a?(Hash) &&
           point["x"].is_a?(Numeric) &&
           point["y"].is_a?(Numeric) &&
           point["x"].finite? &&
           point["y"].finite? &&
           point["x"].between?(0, 1600) &&
           point["y"].between?(0, 900)
      errors.add(:data, "contains invalid point coordinates")
      return
    end
  end
rescue JSON::ParserError, TypeError
  errors.add(:data, "must contain valid JSON")
end
end
