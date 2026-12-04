require "test_helper"

class DrawingTest < ActiveSupport::TestCase
  self.fixture_table_names = []

  setup do
    @board = Board.create!(title: "Drawing Test Board")

    @page = @board.pages.create!(
      name: "Page 1",
      position: 1
    )
  end

  def valid_drawing
    @page.drawings.new(
      nickname: "Maryam",
      tool: "pen",
      color: "#6658e8",
      stroke_width: 4,
      data: { points: [ { x: 100, y: 100 } ] }.to_json
    )
  end

  test "should be valid with valid attributes" do
    assert valid_drawing.valid?
  end

  test "should accept all supported drawing tools" do
  %w[pen eraser rectangle circle text].each do |tool|
    drawing = valid_drawing
    drawing.tool = tool

    if tool == "text"
      drawing.data = {
        points: [ { x: 100, y: 100 } ],
        text: "Hello Canvasly"
      }.to_json
    end

    assert drawing.valid?, "#{tool} should be valid"
  end
end

test "should reject empty text" do
  drawing = valid_drawing
  drawing.tool = "text"
  drawing.data = {
    points: [ { x: 100, y: 100 } ],
    text: " "
  }.to_json

  assert_not drawing.valid?
  assert_includes drawing.errors[:data],
                  "must contain text between 1 and 200 characters"
end

test "should reject text longer than 200 characters" do
  drawing = valid_drawing
  drawing.tool = "text"
  drawing.data = {
    points: [ { x: 100, y: 100 } ],
    text: "a" * 201
  }.to_json

  assert_not drawing.valid?
  assert_includes drawing.errors[:data],
                  "must contain text between 1 and 200 characters"
end

  test "should reject invalid tools" do
    drawing = valid_drawing
    drawing.tool = "unknown"

    assert_not drawing.valid?
    assert_includes drawing.errors[:tool], "is not included in the list"
  end

  test "should accept valid hexadecimal colors" do
    %w[#000000 #FFFFFF #6658e8].each do |color|
      drawing = valid_drawing
      drawing.color = color

      assert drawing.valid?, "#{color} should be valid"
    end
  end

  test "should reject invalid colors" do
    [ "red", "#123", "#GGGGGG", "6658e8" ].each do |color|
      drawing = valid_drawing
      drawing.color = color

      assert_not drawing.valid?, "#{color} should be invalid"
    end
  end

  test "should accept stroke widths between 1 and 20" do
    [ 1, 4, 20 ].each do |width|
      drawing = valid_drawing
      drawing.stroke_width = width

      assert drawing.valid?, "#{width} should be valid"
    end
  end

  test "should reject stroke widths outside the allowed range" do
    [ 0, 0.5, 1.5, 4.5, 21, 100 ].each do |width|
      drawing = valid_drawing
      drawing.stroke_width = width

      assert_not drawing.valid?, "#{width} should be invalid"
    end
  end

  test "should require a nickname" do
    drawing = valid_drawing
    drawing.nickname = ""

    assert_not drawing.valid?
    assert_includes drawing.errors[:nickname], "can't be blank"
  end

  test "should reject nicknames longer than 30 characters" do
    drawing = valid_drawing
    drawing.nickname = "a" * 31

    assert_not drawing.valid?
  end

  test "should require drawing data" do
    drawing = valid_drawing
    drawing.data = nil

    assert_not drawing.valid?
    assert_includes drawing.errors[:data], "can't be blank"
  end

  test "rejects empty points" do
  drawing = valid_drawing
  drawing.data = { points: [] }.to_json

  assert_not drawing.valid?
  assert_includes drawing.errors[:data],
                  "must contain between 1 and 5000 points"
end

test "rejects points outside canvas boundaries" do
  drawing = valid_drawing
  drawing.data = { points: [ { x: 1601, y: 100 } ] }.to_json

  assert_not drawing.valid?
  assert_includes drawing.errors[:data],
                  "contains invalid point coordinates"
end

test "rejects non numeric coordinates" do
  drawing = valid_drawing
  drawing.data = { points: [ { x: "abc", y: 100 } ] }.to_json

  assert_not drawing.valid?
  assert_includes drawing.errors[:data],
                  "contains invalid point coordinates"
end

test "rejects more than 5000 points" do
  drawing = valid_drawing
  drawing.data = {
    points: Array.new(5001) { { x: 100, y: 100 } }
  }.to_json

  assert_not drawing.valid?
  assert_includes drawing.errors[:data],
                  "must contain between 1 and 5000 points"
end
test "rejects valid JSON that is not an object" do
  [ "null", "123", '["invalid"]' ].each do |data|
    drawing = valid_drawing
    drawing.data = data

    assert_not drawing.valid?, "#{data} should be invalid"
    assert_includes drawing.errors[:data],
                    "must contain valid JSON object"
  end
end
end
