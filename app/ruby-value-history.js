// Runs inside the same Ruby VM and evaluation as the user's program.
export const rubyValueHistory = `class CodefieldValueHistory
  attr_reader :entries, :limited

  def initialize
    @entries, @last, @events = [], {}, 0
    @limited = false
    @trace = TracePoint.new(:line, :b_return, :return) do |event|
      next unless event.path == '(playground)'
      @events += 1
      if @events > 240 || @entries.size >= 480
        @limited = true
        @trace.disable
        next
      end
      capture(event.binding, event.lineno)
      if event.event != :line
        record(event.event == :b_return ? 'Block result' : 'Method result', event.return_value, event.lineno)
      end
    end
  end

  def run(environment, &program)
    @trace.enable(&program)
  ensure
    @trace.disable
    capture(environment, nil)
  end

  def capture(environment, line)
    names = environment.local_variables
    @limited = true if names.size > 64
    names.first(64).each do |name|
      record(name.to_s, environment.local_variable_get(name), line)
    end
  end

  def record(name, value, line)
    text = display(value)
    return if @last[name] == text
    if @entries.size >= 480
      @limited = true
      return
    end
    @last[name] = text
    @entries << {name: name, value: text, line: line}
  rescue StandardError
    # Inspection must never interrupt the user's program.
  end

  def display(value, depth = 0)
    case value
    when NilClass then 'nil'
    when TrueClass then 'true'
    when FalseClass then 'false'
    when Integer then Integer.instance_method(:to_s).bind_call(value)
    when Float then Float.instance_method(:to_s).bind_call(value)
    when Symbol then Symbol.instance_method(:inspect).bind_call(value)
    when String
      prefix = String.instance_method(:[]).bind_call(value, 0, 96)
      prefix.inspect + (String.instance_method(:length).bind_call(value) > 96 ? '…' : '')
    when Array, Hash, Set
      return '…' if depth >= 3
      items = []
      if Hash === value
        Hash.instance_method(:each_pair).bind_call(value) do |k, v|
          break items << '…' if items.size >= 8
          items << display(k, depth + 1) + ' => ' + display(v, depth + 1)
        end
        '{' + items.join(', ') + '}'
      else
        kind = Array === value ? Array : Set
        kind.instance_method(:each).bind_call(value) do |v|
          break items << '…' if items.size >= 8
          items << display(v, depth + 1)
        end
        (kind == Array ? '[' : 'Set[') + items.join(', ') + ']'
      end
    else
      '<' + Object.instance_method(:class).bind_call(value).to_s + '>'
    end.slice(0, 512)
  end
end`;
